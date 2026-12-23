// src/pastoral-groups/pastoral-groups.service.ts
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { ROLE_NAMES } from '../common/constrants/role-names.constants';
import { generateSlug } from '../common/utils/slug.util';
import { CreatePastoralGroupDto } from './dto/create-pastoral-group.dto';
import { UpdatePastoralGroupDto } from './dto/update-pastoral-group.dto';

// O que o visitante pode ver (UC034). defaultRole, createdAt e updatedAt são internos.
const PUBLIC_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  contact: true,
} satisfies Prisma.PastoralGroupSelect;

const DUPLICATE_NAME = 'Já existe uma pastoral com esse nome.';
const DUPLICATE_SLUG = 'Já existe uma pastoral com esse slug.';
const MAX_SLUG_ATTEMPTS = 5;
const SLUG_BASE_MAX = 110; // slug é VarChar(120); sobra espaço para "-NN"

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

@Injectable()
export class PastoralGroupsService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(dto: CreatePastoralGroupDto) {
    const { slug, ...rest } = dto;

    // Slug explícito: conflito é erro do usuário (409)
    if (slug) {
      try {
        return await this.prismaService.pastoralGroup.create({
          data: { ...rest, slug },
        });
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ConflictException(
            (await this.isNameTaken(rest.name))
              ? DUPLICATE_NAME
              : DUPLICATE_SLUG,
          );
        }
        throw error;
      }
    }

    // Slug automático: sufixo + retry (o UNIQUE do banco é a defesa final contra corrida).
    // Não dependemos de error.meta.target: se o nome existe, o conflito é de nome.
    const base =
      generateSlug(rest.name).slice(0, SLUG_BASE_MAX).replace(/-+$/, '') ||
      'pastoral';
    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
      const finalSlug = await this.nextFreeSlug(base);
      try {
        return await this.prismaService.pastoralGroup.create({
          data: { ...rest, slug: finalSlug },
        });
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        if (await this.isNameTaken(rest.name)) {
          throw new ConflictException(DUPLICATE_NAME);
        }
        // conflito de slug (outra request pegou o mesmo): recalcula
      }
    }
    throw new ConflictException(
      'Não foi possível gerar um slug único, tente novamente',
    );
  }

  findAllPublic() {
    return this.prismaService.pastoralGroup.findMany({
      select: PUBLIC_SELECT,
      orderBy: { name: 'asc' },
    });
  }

  async findOnePublic(id: number) {
    const pastoral = await this.prismaService.pastoralGroup.findUnique({
      where: { id },
      select: PUBLIC_SELECT,
    });
    if (!pastoral) throw new NotFoundException('Pastoral não encontrada');
    return pastoral;
  }

  async findBySlugPublic(slug: string) {
    const pastoral = await this.prismaService.pastoralGroup.findUnique({
      where: { slug },
      select: PUBLIC_SELECT,
    });
    if (!pastoral) throw new NotFoundException('Pastoral não encontrada');
    return pastoral;
  }

  findAllInternal() {
    return this.prismaService.pastoralGroup.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOneInternal(id: number) {
    const pastoral = await this.prismaService.pastoralGroup.findUnique({
      where: { id },
    });
    if (!pastoral) throw new NotFoundException('Pastoral não encontrada');
    return pastoral;
  }

  async update(id: number, dto: UpdatePastoralGroupDto, user: AuthUser) {
    const current = await this.findOneInternal(id);

    if (user.roleName === ROLE_NAMES.COORDENADOR) {
      // RN006: só a própria pastoral
      if (user.pastoralGroupId == null || id !== user.pastoralGroupId) {
        throw new ForbiddenException(
          'Você só pode editar sua própria pastoral.',
        );
      }
      // UC033: Coordenador edita o CONTEÚDO, não a identidade (nome e endereço no site)
      if (dto.name !== undefined && dto.name !== current.name) {
        throw new ForbiddenException(
          'Apenas o Admin Geral pode alterar o nome da pastoral.',
        );
      }
      if (dto.slug !== undefined && dto.slug !== current.slug) {
        throw new ForbiddenException(
          'Apenas o Admin Geral pode alterar o endereço (slug) da pastoral.',
        );
      }
    }

    // O slug NÃO é regenerado quando o nome muda (links públicos/SEO estáveis).
    try {
      return await this.prismaService.pastoralGroup.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const nameTaken =
          dto.name !== undefined && (await this.isNameTaken(dto.name, id));
        throw new ConflictException(
          nameTaken ? DUPLICATE_NAME : DUPLICATE_SLUG,
        );
      }
      throw error;
    }
  }

  async remove(id: number) {
    await this.findOneInternal(id);

    const [users, volunteers, schedules] = await Promise.all([
      this.prismaService.user.count({ where: { pastoralGroupId: id } }),
      this.prismaService.volunteer.count({ where: { pastoralGroupId: id } }),
      this.prismaService.schedule.count({ where: { pastoralGroupId: id } }),
    ]);

    if (users + volunteers + schedules > 0) {
      const parts = [
        users && `${users} usuário(s)`,
        volunteers && `${volunteers} voluntário(s)`,
        schedules && `${schedules} escala(s)`,
      ].filter(Boolean);

      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `Não é possível remover: a pastoral possui ${parts.join(', ')}. Reatribua ou remova esses registros primeiro.`,
        blockers: { users, volunteers, schedules },
      });
    }

    // A FK Restrict continua sendo a defesa real contra corrida (vira 409 pelo PrismaExceptionFilter).
    // Vínculos com Missa/Evento caem em cascata, por desenho.
    return this.prismaService.pastoralGroup.delete({ where: { id } });
  }

  // ---- helpers ----

  private async isNameTaken(name: string, exceptId?: number) {
    const other = await this.prismaService.pastoralGroup.findUnique({
      where: { name },
      select: { id: true },
    });
    return !!other && other.id !== exceptId;
  }

  // Slug livre: base, base-2, base-3...
  private async nextFreeSlug(base: string): Promise<string> {
    const existing = await this.prismaService.pastoralGroup.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    const taken = new Set(existing.map((e) => e.slug));
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  }
}
