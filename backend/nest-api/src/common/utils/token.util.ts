import { createHash, randomBytes } from 'crypto';

/** 32 bytes aleatórios em base64url (43 caracteres). */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Só o hash vai para o banco. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** O token vai no fragmento (#) para não cair em log de proxy. */
export function buildTokenLink(
  baseUrl: string,
  path: string,
  token: string,
): string {
  return `${baseUrl.replace(/\/+$/, '')}${path}#token=${token}`;
}
