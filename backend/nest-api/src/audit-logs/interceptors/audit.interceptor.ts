import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import {
  AUDITABLE_KEY,
  AUDITABLE_OPTIONS_KEY,
  AuditableOptions,
} from '../decorators/auditable.decorator';
import { AuditLogsService } from '../audit-logs.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../../auth/decorators/current-user.decorator';

type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

/** O que o interceptor lê da request do Express. */
type AuditRequest = {
  method: string;
  params?: Record<string, string>;
  body?: unknown;
  user?: AuthUser;
};

/** Qualquer delegate do Prisma (prisma.mass, prisma.event...) visto de forma genérica. */
type FindUniqueFn = (args: {
  where: { id: string | number };
}) => Promise<unknown>;

// Comparação em minúsculas (case-insensitive). Nunca vão para os logs (RNF005 + RNF011).
const SENSITIVE_KEYS = new Set([
  'passwordhash',
  'senha_hash',
  'password',
  'newpassword',
  'senha',
  'token',
  'accesstoken',
  'refreshtoken',
  'tokenhash',
  'link', // link de convite carrega o token
]);

// Dados pessoais (LGPD, RNF007): a chave permanece, o valor é mascarado.
const PII_KEYS = new Set([
  'phone',
  'telefone',
  'email',
  'contact',
  'contato',
  'ipaddress',
  'ip_address',
]);

const REDACTED = '[REDACTED]';

// Rótulo curto do item para a tela "Últimas alterações".
const LABEL_KEYS = ['name', 'title', 'nome', 'titulo'];
// Entidades cujo "name" é nome de pessoa (LGPD, RNF007): não gravam rótulo.
const NO_LABEL_ENTITIES = new Set(['User', 'Volunteer']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

export function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((v: unknown) => sanitize(v));
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      const k = key.toLowerCase();
      if (SENSITIVE_KEYS.has(k)) continue;
      out[key] = PII_KEYS.has(k) && val != null ? REDACTED : sanitize(val);
    }
    return out;
  }
  return value;
}

function pickLabel(data: unknown): string | undefined {
  if (!isRecord(data)) return undefined;
  for (const key of LABEL_KEYS) {
    const v = data[key];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 120);
  }
  return undefined;
}

function resolveLabel(
  entity: string,
  response: unknown,
  previousData: unknown,
): string | undefined {
  if (NO_LABEL_ENTITIES.has(entity)) return undefined;
  return pickLabel(response) ?? pickLabel(previousData);
}

// Ação padrão pelo método HTTP; o decorator pode sobrescrever (ex: POST de sub-rota = UPDATE).
function resolveAction(
  method: string,
  forced?: AuditAction,
): AuditAction | undefined {
  if (forced) return forced;
  if (method === 'POST') return 'CREATE';
  if (method === 'PATCH' || method === 'PUT') return 'UPDATE';
  if (method === 'DELETE') return 'DELETE';
  return undefined;
}

function resolveEntityId(
  options: AuditableOptions,
  request: AuditRequest,
  response: unknown,
): string | undefined {
  const responseId = isRecord(response) ? response.id : undefined;
  const raw: unknown =
    typeof options.entityId === 'function'
      ? options.entityId({
          params: request.params ?? {},
          body: request.body,
          response,
        })
      : (options.entityId ?? responseId ?? request.params?.id);

  // Só ids escalares viram entityId; qualquer outra coisa não é logada.
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  if (raw === '') return undefined;
  // audit.entityId é VarChar(36): trunca para nunca estourar (P2000) e perder o log
  return String(raw).slice(0, 36);
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly auditLogsService: AuditLogsService,
    private readonly prismaService: PrismaService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const entityName = this.reflector.get<string>(
      AUDITABLE_KEY,
      context.getHandler(),
    );
    if (!entityName) return next.handle();

    const options =
      this.reflector.get<AuditableOptions>(
        AUDITABLE_OPTIONS_KEY,
        context.getHandler(),
      ) ?? {};

    const request = context.switchToHttp().getRequest<AuditRequest>();
    const userId = request.user?.userId;
    // Proteção extra: sem usuário autenticado (rota pública), não loga
    if (!userId) return next.handle();

    const action = resolveAction(request.method, options.action);
    if (!action) return next.handle();

    const paramId = request.params?.id;
    const modelKey = entityName.charAt(0).toLowerCase() + entityName.slice(1);

    let previousData: unknown = null;

    // Em UPDATE/DELETE busca o registro ANTES de a request seguir (dados_anteriores reais)
    if ((action === 'UPDATE' || action === 'DELETE') && paramId) {
      // Acesso dinâmico ao model: o nome vem do @Auditable('X').
      const delegate = (
        this.prismaService as unknown as Record<string, unknown>
      )[modelKey];
      const findUnique = isRecord(delegate) ? delegate.findUnique : undefined;

      if (typeof findUnique !== 'function') {
        // @Auditable('X') sem model prisma.x: antes isso falhava em silêncio
        this.logger.warn(
          `@Auditable('${entityName}'): model "${modelKey}" não existe no Prisma; dados_anteriores não serão gravados.`,
        );
      } else {
        try {
          // ids numéricos chegam como string na URL; models com id Int exigem number
          const id = /^\d+$/.test(paramId) ? Number(paramId) : paramId;
          previousData = await (findUnique as FindUniqueFn).call(delegate, {
            where: { id },
          });
        } catch {
          previousData = null;
        }
      }
    }

    return next.handle().pipe(
      tap({
        next: (response: unknown) => {
          // fire-and-forget: falha no log NUNCA derruba nem atrasa a request principal.
          // Se o handler lançar exceção, o `next` do tap não roda: nada é logado.
          void this.record(
            action,
            userId,
            entityName,
            options,
            request,
            previousData,
            response,
          );
        },
      }),
    );
  }

  private async record(
    action: AuditAction,
    userId: string,
    entity: string,
    options: AuditableOptions,
    request: AuditRequest,
    previousData: unknown,
    response: unknown,
  ) {
    try {
      const entityId = resolveEntityId(options, request, response);
      if (!entityId) return;

      await this.auditLogsService.create({
        userId,
        action,
        entity,
        entityId,
        label: resolveLabel(entity, response, previousData),
        previousData: previousData ? sanitize(previousData) : undefined,
        newData:
          action === 'DELETE' || !response ? undefined : sanitize(response),
      });
    } catch (error) {
      this.logger.error(
        `Falha ao gravar audit log (${entity} ${action})`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
