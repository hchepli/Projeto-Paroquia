import type { MailMessage } from '../mail.service';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function passwordResetMail(params: {
  to: string;
  name: string;
  link: string;
  minutes: number;
}): MailMessage {
  const { to, name, link, minutes } = params;
  const intro = `Olá, ${name}. Recebemos um pedido para criar uma nova senha no sistema da paróquia.`;
  const validity = `O link vale por ${minutes} minutos e só pode ser usado uma vez.`;
  const ignore =
    'Se você não fez esse pedido, ignore este e-mail. Sua senha continua a mesma.';

  return {
    to,
    subject: 'Criar uma nova senha',
    text: `${intro}\n\nAbra o link para criar a nova senha:\n${link}\n\n${validity}\n${ignore}`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(link)}">Criar nova senha</a></p><p>${validity}</p><p>${ignore}</p>`,
  };
}
