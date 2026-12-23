import { Logger } from '@nestjs/common';
import { MailMessage, MailService } from './mail.service';

/**
 * PENDÊNCIA DE PRODUÇÃO: usado enquanto não há domínio e provedor de e-mail.
 * Não envia nada e nunca registra destinatário, assunto ou link.
 */
export class DisabledMailService extends MailService {
  readonly enabled = false;
  private readonly logger = new Logger(DisabledMailService.name);

  constructor() {
    super();
    this.logger.warn(
      'PENDÊNCIA: envio de e-mail DESLIGADO (MAIL_PROVIDER=disabled). A recuperação de senha não funciona até configurar o SMTP.',
    );
  }

  send(_message: MailMessage): Promise<void> {
    this.logger.warn('E-mail não enviado: MAIL_PROVIDER=disabled.');
    return Promise.resolve();
  }
}
