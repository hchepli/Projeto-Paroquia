import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Rate limit do login (RNF017), por E-MAIL e não por IP: o Nest só
 * enxerga o IP do servidor Next, então limitar por IP bloquearia todo mundo.
 */
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  // A assinatura da classe-mãe exige Promise; não há nada assíncrono aqui.
  protected getTracker(req: Record<string, unknown>): Promise<string> {
    const body = req.body as { email?: unknown } | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = typeof req.ip === 'string' ? req.ip : 'desconhecido';
    return Promise.resolve(email ? `login:${email}` : `login-ip:${ip}`);
  }
}
