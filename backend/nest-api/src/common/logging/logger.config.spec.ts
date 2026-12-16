import {
  resolveRequestId,
  stripQuery,
  isHealthCheck,
  serializeReq,
  serializeRes,
} from './logger.config';

const UUID = '3f2b8c1e-9a4d-4e6f-8b1a-2c3d4e5f6a7b';
const UUID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('logger.config', () => {
  describe('resolveRequestId', () => {
    it('aceita UUID válido vindo do Caddy', () => {
      expect(resolveRequestId(UUID)).toBe(UUID);
    });

    it('normaliza para minúsculas', () => {
      expect(resolveRequestId(UUID.toUpperCase())).toBe(UUID);
    });

    it('usa o primeiro valor se vier repetido', () => {
      expect(resolveRequestId([UUID, 'outro'])).toBe(UUID);
    });

    it.each([undefined, '', 'abc', 'x'.repeat(500), `${UUID}\nFAKE LOG`])(
      'gera um novo id para valor inválido (%p)',
      (value) => {
        const id = resolveRequestId(value);
        expect(id).toMatch(UUID_SHAPE);
        expect(id).not.toBe(value);
      },
    );
  });

  describe('stripQuery / isHealthCheck', () => {
    it('remove a query string', () => {
      expect(stripQuery('/volunteers?search=Maria&page=2')).toBe('/volunteers');
      expect(stripQuery('/masses')).toBe('/masses');
      expect(stripQuery(undefined)).toBe('');
    });

    it('reconhece rotas de health, com ou sem query', () => {
      expect(isHealthCheck('/health/live')).toBe(true);
      expect(isHealthCheck('/health/ready?x=1')).toBe(true);
      expect(isHealthCheck('/masses')).toBe(false);
    });
  });

  describe('serializers', () => {
    it('req: só id, método e rota (sem IP, headers, query ou corpo)', () => {
      const out = serializeReq({
        id: UUID,
        method: 'GET',
        url: '/volunteers?search=Maria',
        remoteAddress: '203.0.113.9',
        headers: { authorization: 'Bearer x', cookie: 'access_token=y' },
        body: { email: 'a@b.com' },
      } as Parameters<typeof serializeReq>[0]);

      expect(out).toEqual({ id: UUID, method: 'GET', url: '/volunteers' });
    });

    it('res: só o status', () => {
      expect(
        serializeRes({ statusCode: 201, headers: { 'set-cookie': 'z' } } as {
          statusCode: number;
        }),
      ).toEqual({ statusCode: 201 });
    });
  });
});
