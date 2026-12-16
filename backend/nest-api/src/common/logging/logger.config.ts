import { randomUUID } from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';

export const REQUEST_ID_HEADER = 'x-request-id';

// Aceita só UUID (o Caddy gera v4). Qualquer outra coisa é ignorada:
// evita log injection e ids gigantes vindos de fora.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function resolveRequestId(
  header: string | string[] | undefined,
): string {
  const value = Array.isArray(header) ? header[0] : header;
  return value && UUID_RE.test(value) ? value.toLowerCase() : randomUUID();
}

// Query string pode carregar dado pessoal (?search=Maria): nunca vai pro log.
export function stripQuery(url: string | undefined): string {
  if (!url) return '';
  const i = url.indexOf('?');
  return i === -1 ? url : url.slice(0, i);
}

export function isHealthCheck(url: string | undefined): boolean {
  return stripQuery(url).startsWith('/health');
}

type SerializableReq = { id?: unknown; method?: string; url?: string };
type SerializableRes = { statusCode?: number };

// Lista BRANCA: só método e rota. Sem IP, sem headers, sem corpo (LGPD, RNF007).
export function serializeReq(req: SerializableReq) {
  return { id: req.id, method: req.method, url: stripQuery(req.url) };
}

export function serializeRes(res: SerializableRes) {
  return { statusCode: res.statusCode };
}

export function buildLoggerParams(config: ConfigService): Params {
  const isProduction = config.get<string>('NODE_ENV') === 'production';

  return {
    pinoHttp: {
      level: config.get<string>('LOG_LEVEL') ?? 'info',

      genReqId: (req: IncomingMessage, res: ServerResponse) => {
        const id = resolveRequestId(req.headers[REQUEST_ID_HEADER]);
        res.setHeader('X-Request-Id', id);
        return id;
      },

      // Logs feitos dentro da request (Logger do Nest) levam só o reqId,
      // não o objeto req inteiro.
      quietReqLogger: true,

      // Healthcheck do Docker e monitor externo: não poluir o log.
      autoLogging: { ignore: (req: IncomingMessage) => isHealthCheck(req.url) },

      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },

      serializers: { req: serializeReq, res: serializeRes },

      // Segunda barreira (os serializers já não incluem headers).
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
        ],
        remove: true,
      },

      // Legível em dev; JSON puro em produção.
      transport: isProduction
        ? undefined
        : {
            target: 'pino-pretty',
            options: { singleLine: true, translateTime: 'SYS:HH:MM:ss' },
          },
    },
  };
}
