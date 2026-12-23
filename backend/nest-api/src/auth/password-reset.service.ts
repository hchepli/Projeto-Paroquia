import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { passwordResetMail } from '../mail/templates/password-reset.template';
import {
  buildTokenLink,
  generateToken,
  hashToken,
} from '../common/utils/token.util';

export const RESET_TOKEN_MINUTES = 30;
export const FORGOT_MESSAGE = `Se este e-mail estiver cadastrado, enviaremos um link para criar uma nova senha. O link vale por ${RESET_TOKEN_MINUTES} minutos.`;
export const INVALID_RESET_MESSAGE =
  'Este link não vale mais. Peça um novo link de recuperação de senha.';

const SALT_ROUNDS = 10;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  forgotPassword(email: string) {
    // Sem await: o tempo de resposta é o mesmo para e-mail que existe ou não.
    void this.sendResetLink(email).catch((error: unknown) => {
      // Só o código/tipo do erro: a mensagem do SMTP pode trazer o e-mail.
      const { code, name } = error as { code?: string; name?: string };
      this.logger.error(
        `Falha na recuperação de senha (${code ?? name ?? 'erro'})`,
      );
    });
    return { message: FORGOT_MESSAGE };
  }

  async sendResetLink(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE') return;

    if (!this.mail.enabled) {
      this.logger.warn(
        'Pedido de recuperação ignorado: MAIL_PROVIDER=disabled.',
      );
      return;
    }

    const token = generateToken();
    await this.prisma.$transaction(async (tx) => {
      // Trava o usuário: dois pedidos juntos não deixam dois links válidos
      await tx.$queryRaw`SELECT id FROM usuarios WHERE id = ${user.id} FOR UPDATE`;
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
        },
      });
    });

    await this.mail.send(
      passwordResetMail({
        to: user.email,
        name: user.name,
        minutes: RESET_TOKEN_MINUTES,
        link: buildTokenLink(
          this.config.getOrThrow<string>('ADMIN_URL'),
          '/redefinir-senha',
          token,
        ),
      }),
    );
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = hashToken(token);
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // Consumo atômico: de duas requisições juntas, só uma atualiza a linha
      const consumed = await tx.passwordResetToken.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count === 0) {
        throw new BadRequestException(INVALID_RESET_MESSAGE);
      }

      const record = await tx.passwordResetToken.findUniqueOrThrow({
        where: { tokenHash },
        select: { userId: true, user: { select: { status: true } } },
      });
      if (record.user.status !== 'ACTIVE') {
        throw new BadRequestException(INVALID_RESET_MESSAGE);
      }

      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash, passwordChangedAt: now },
      });
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      });
    });

    return { message: 'Senha alterada. Entre com a nova senha.' };
  }
}
