import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ROLE_NAMES } from '../common/constrants/role-names.constants';
import {
  buildTokenLink,
  generateToken,
  hashToken,
} from '../common/utils/token.util';
import { CreateCoordinatorInviteDto } from './dto/create-coordinator-invite.dto';
import { AcceptCoordinatorInviteDto } from './dto/accept-coordinator-invite.dto';

export const DEFAULT_INVITE_DAYS = 3;
export const INVALID_INVITE_MESSAGE =
  'Este convite não vale mais. Peça um novo convite à secretaria.';

const SALT_ROUNDS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export type InviteStatus = 'PENDING' | 'USED' | 'EXPIRED' | 'REVOKED';

export function inviteStatus(invite: {
  usedAt: Date | null;
  revokedAt: Date | null;
  expiresAt: Date;
}): InviteStatus {
  if (invite.usedAt) return 'USED';
  if (invite.revokedAt) return 'REVOKED';
  return invite.expiresAt.getTime() <= Date.now() ? 'EXPIRED' : 'PENDING';
}

@Injectable()
export class CoordinatorInvitesService {
  private readonly logger = new Logger(CoordinatorInvitesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async create(dto: CreateCoordinatorInviteDto, createdById: string) {
    const pastoralGroup = await this.prisma.pastoralGroup.findUnique({
      where: { id: dto.pastoralGroupId },
      select: { id: true, name: true },
    });
    if (!pastoralGroup) {
      throw new BadRequestException('Pastoral informada não existe.');
    }

    const token = generateToken();
    const days = dto.validDays ?? DEFAULT_INVITE_DAYS;
    const invite = await this.prisma.coordinatorInvite.create({
      data: {
        pastoralGroupId: pastoralGroup.id,
        email: dto.email ?? null,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + days * DAY_MS),
        createdById,
      },
      select: { id: true, email: true, expiresAt: true },
    });

    // O link só aparece nesta resposta: o banco guarda apenas o hash
    return {
      ...invite,
      pastoralGroup,
      link: buildTokenLink(
        this.config.getOrThrow<string>('ADMIN_URL'),
        '/convite',
        token,
      ),
    };
  }

  async findAll() {
    const invites = await this.prisma.coordinatorInvite.findMany({
      select: {
        id: true,
        email: true,
        expiresAt: true,
        usedAt: true,
        revokedAt: true,
        createdAt: true,
        pastoralGroup: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        acceptedUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return invites.map((i) => ({ ...i, status: inviteStatus(i) }));
  }

  async revoke(id: string) {
    const revokedAt = new Date();
    const result = await this.prisma.coordinatorInvite.updateMany({
      where: { id, usedAt: null, revokedAt: null },
      data: { revokedAt },
    });

    if (result.count === 0) {
      const invite = await this.prisma.coordinatorInvite.findUnique({
        where: { id },
        select: { usedAt: true },
      });
      if (!invite) throw new NotFoundException('Convite não encontrado.');
      throw new ConflictException(
        invite.usedAt
          ? 'Este convite já foi usado.'
          : 'Este convite já foi cancelado.',
      );
    }
    return { id, revokedAt };
  }

  async validate(token: string) {
    const invite = await this.prisma.coordinatorInvite.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        usedAt: true,
        revokedAt: true,
        expiresAt: true,
        pastoralGroup: { select: { name: true } },
      },
    });
    if (!invite || inviteStatus(invite) !== 'PENDING') {
      throw new BadRequestException(INVALID_INVITE_MESSAGE);
    }
    return { pastoralGroupName: invite.pastoralGroup.name };
  }

  async accept(dto: AcceptCoordinatorInviteDto) {
    const tokenHash = hashToken(dto.token);
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const now = new Date();

    let accepted: {
      userId: string;
      inviteId: string;
      createdById: string;
      pastoralGroupId: number;
    };

    try {
      // Qualquer erro aqui dentro desfaz tudo, e o convite NÃO é consumido
      accepted = await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.coordinatorInvite.updateMany({
          where: {
            tokenHash,
            usedAt: null,
            revokedAt: null,
            expiresAt: { gt: now },
          },
          data: { usedAt: now },
        });
        if (consumed.count === 0) {
          throw new BadRequestException(INVALID_INVITE_MESSAGE);
        }

        const invite = await tx.coordinatorInvite.findUniqueOrThrow({
          where: { tokenHash },
        });
        if (invite.email && invite.email !== dto.email) {
          throw new BadRequestException(
            'Este convite foi feito para outro e-mail.',
          );
        }

        const role = await tx.role.findUniqueOrThrow({
          where: { name: ROLE_NAMES.COORDENADOR },
          select: { id: true },
        });
        const user = await tx.user.create({
          data: {
            name: dto.name,
            email: dto.email,
            passwordHash,
            roleId: role.id,
            pastoralGroupId: invite.pastoralGroupId,
          },
          select: { id: true },
        });
        await tx.coordinatorInvite.update({
          where: { id: invite.id },
          data: { acceptedUserId: user.id },
        });

        return {
          userId: user.id,
          inviteId: invite.id,
          createdById: invite.createdById,
          pastoralGroupId: invite.pastoralGroupId,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Já existe um usuário com esse e-mail. Use outro e-mail ou a opção "Esqueci minha senha".',
        );
      }
      throw error;
    }

    await this.auditAccept(accepted, now);
    return { message: 'Cadastro concluído. Entre com seu e-mail e senha.' };
  }

  // Rota pública: o interceptor não registra. O log fica em nome de quem
  // gerou o link, com o id de quem se cadastrou.
  private async auditAccept(
    data: {
      userId: string;
      inviteId: string;
      createdById: string;
      pastoralGroupId: number;
    },
    usedAt: Date,
  ) {
    try {
      await this.auditLogs.create({
        userId: data.createdById,
        action: 'UPDATE',
        entity: 'CoordinatorInvite',
        entityId: data.inviteId,
        label: 'Convite aceito',
        newData: {
          acceptedUserId: data.userId,
          pastoralGroupId: data.pastoralGroupId,
          usedAt: usedAt.toISOString(),
        },
      });
    } catch {
      this.logger.error('Falha ao gravar audit log (aceite de convite)');
    }
  }
}
