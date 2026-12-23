import * as Joi from 'joi';

// Obrigatória só quando o provider de storage escolhido for `provider`.
// Para o outro provider, aceita ausente ou vazia (o .env.example traz tudo em branco).
const requiredWhen = (provider: 'r2' | 'cloudinary') =>
  Joi.string().when('STORAGE_PROVIDER', {
    is: provider,
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  });

// Obrigatória só quando o envio de e-mail está ligado (MAIL_PROVIDER=smtp).
const requiredForSmtp = () =>
  Joi.string().when('MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  });

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  // Nível do log técnico (pino). Padrão: info.
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace')
    .default('info'),

  // SQL no log é só para dev (achar N+1). Em produção a API não sobe.
  PRISMA_LOG_QUERIES: Joi.boolean()
    .truthy('true')
    .falsy('false')
    .default(false)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.valid(false).messages({
        'any.only':
          'PRISMA_LOG_QUERIES não pode ser true em produção (o SQL iria para os logs).',
      }),
    }),
  PORT: Joi.number().port().default(3000),

  // Quantos proxies confiar no X-Forwarded-For. 0 = nenhum (padrão seguro).
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).default(0),

  // Swagger (/docs): ligado fora de produção; em produção só com ENABLE_SWAGGER=true.
  ENABLE_SWAGGER: Joi.boolean().default(false),

  DATABASE_URL: Joi.string().required(),
  JWT_SECRET: Joi.string().min(32).required(),

  // E-mail (recuperação de senha).
  // PENDÊNCIA DE PRODUÇÃO: "disabled" é temporário, até existir domínio e
  // provedor real. Com "disabled" nenhum e-mail é enviado.
  MAIL_PROVIDER: Joi.string().valid('smtp', 'disabled').required(),
  MAIL_FROM: requiredForSmtp(),
  SMTP_HOST: requiredForSmtp(),
  SMTP_PORT: Joi.number()
    .port()
    .empty('')
    .when('MAIL_PROVIDER', { is: 'smtp', then: Joi.required() }),
  SMTP_USER: Joi.string().allow(''),
  SMTP_PASSWORD: Joi.string().allow(''),
  // true = TLS direto (porta 465). false = STARTTLS quando o servidor oferecer.
  SMTP_SECURE: Joi.boolean().empty('').default(false),

  // Base dos links enviados (nunca vem do header da requisição).
  ADMIN_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),

  STORAGE_PROVIDER: Joi.string().valid('r2', 'cloudinary').required(),

  R2_ACCOUNT_ID: requiredWhen('r2'),
  R2_ACCESS_KEY_ID: requiredWhen('r2'),
  R2_SECRET_ACCESS_KEY: requiredWhen('r2'),
  R2_BUCKET_NAME: requiredWhen('r2'),
  R2_PUBLIC_URL: requiredWhen('r2'),

  CLOUDINARY_CLOUD_NAME: requiredWhen('cloudinary'),
  CLOUDINARY_API_KEY: requiredWhen('cloudinary'),
  CLOUDINARY_API_SECRET: requiredWhen('cloudinary'),
});

// abortEarly:false -> o boot lista TODAS as variáveis com problema de uma vez.
export const envValidationOptions = { abortEarly: false, allowUnknown: true };
