import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import { MailMessage, MailService } from './mail.service';

export class SmtpMailService extends MailService {
  readonly enabled = true;
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    super();
    const user = config.get<string>('SMTP_USER');
    const secure = config.get<string | boolean>('SMTP_SECURE');

    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.transporter = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.getOrThrow('SMTP_PORT')),
      secure: secure === true || secure === 'true',
      // Mailpit não pede autenticação
      auth: user
        ? { user, pass: config.get<string>('SMTP_PASSWORD') }
        : undefined,
      connectionTimeout: 10_000,
      socketTimeout: 10_000,
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, ...message });
  }
}
