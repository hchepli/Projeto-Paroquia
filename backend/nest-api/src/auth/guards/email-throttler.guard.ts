import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

export const EMAIL_LIMIT = 3;
export const EMAIL_TTL_MS = 15 * 60_000;

/**
 * Limite por E-MAIL do "esqueci a senha" (RNF017): 3 pedidos a cada 15 min.
 * Vale igual para e-mail que existe ou não, então não revela cadastros.
 */
@Injectable()
export class EmailThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, unknown>): Promise<string> {
    const body = req.body as { email?: unknown } | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = typeof req.ip === 'string' ? req.ip : 'desconhecido';
    return Promise.resolve(email ? `email:${email}` : `email-ip:${ip}`);
  }

  // O @Throttle da rota é o limite por IP; aqui ele é trocado pelo de e-mail.
  protected handleRequest(props: ThrottlerRequest): Promise<boolean> {
    return super.handleRequest({
      ...props,
      limit: EMAIL_LIMIT,
      ttl: EMAIL_TTL_MS,
      blockDuration: EMAIL_TTL_MS,
    });
  }
}
