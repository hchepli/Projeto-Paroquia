import { envValidationSchema } from './env.validation';

// Só olha os erros das chaves deste teste; as demais obrigatórias podem faltar.
function errorsFor(env: Record<string, unknown>, key: string) {
  const { error } = envValidationSchema.validate(env, {
    abortEarly: false,
    allowUnknown: true,
  });
  return (error?.details ?? []).filter((d) => d.path[0] === key);
}

describe('env.validation - logs', () => {
  it('recusa PRISMA_LOG_QUERIES=true em produção', () => {
    const errors = errorsFor(
      { NODE_ENV: 'production', PRISMA_LOG_QUERIES: 'true' },
      'PRISMA_LOG_QUERIES',
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('não pode ser true em produção');
  });

  it('aceita PRISMA_LOG_QUERIES=true fora de produção', () => {
    expect(
      errorsFor(
        { NODE_ENV: 'development', PRISMA_LOG_QUERIES: 'true' },
        'PRISMA_LOG_QUERIES',
      ),
    ).toHaveLength(0);
  });

  it('aceita PRISMA_LOG_QUERIES=false em produção', () => {
    expect(
      errorsFor(
        { NODE_ENV: 'production', PRISMA_LOG_QUERIES: 'false' },
        'PRISMA_LOG_QUERIES',
      ),
    ).toHaveLength(0);
  });

  it('recusa LOG_LEVEL inválido', () => {
    expect(errorsFor({ LOG_LEVEL: 'barulhento' }, 'LOG_LEVEL')).toHaveLength(1);
  });

  it('LOG_LEVEL padrão é info', () => {
    const { value } = envValidationSchema.validate({}, { allowUnknown: true });
    expect((value as { LOG_LEVEL: string }).LOG_LEVEL).toBe('info');
  });
});

describe('env.validation - e-mail', () => {
  it('exige MAIL_PROVIDER e ADMIN_URL', () => {
    expect(errorsFor({}, 'MAIL_PROVIDER')).toHaveLength(1);
    expect(errorsFor({}, 'ADMIN_URL')).toHaveLength(1);
  });

  it('com smtp, exige host, porta e remetente', () => {
    const env = { MAIL_PROVIDER: 'smtp' };
    expect(errorsFor(env, 'SMTP_HOST')).toHaveLength(1);
    expect(errorsFor(env, 'SMTP_PORT')).toHaveLength(1);
    expect(errorsFor(env, 'MAIL_FROM')).toHaveLength(1);
  });

  it('com disabled, aceita os dados de SMTP vazios', () => {
    const env = {
      MAIL_PROVIDER: 'disabled',
      SMTP_HOST: '',
      SMTP_PORT: '',
      MAIL_FROM: '',
    };
    expect(errorsFor(env, 'SMTP_HOST')).toHaveLength(0);
    expect(errorsFor(env, 'SMTP_PORT')).toHaveLength(0);
    expect(errorsFor(env, 'MAIL_FROM')).toHaveLength(0);
  });
});
