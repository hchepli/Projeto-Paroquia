export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Contrato de envio. A implementação é escolhida por MAIL_PROVIDER. */
export abstract class MailService {
  /** false = envio desligado (MAIL_PROVIDER=disabled). */
  abstract readonly enabled: boolean;
  abstract send(message: MailMessage): Promise<void>;
}
