import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { MailMessage, MailService } from './../src/mail/mail.service';

// Cria e apaga só os próprios registros (sufixo único por execução).
const RUN = Date.now();
const email = (name: string) => `${name}.${RUN}@e2e.test`;
const PASSWORD = 'senha12345';

describe('Acesso: recuperação de senha e convite (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const sent: MailMessage[] = [];
  let pastoralId: number;
  let ip = 0;

  // IP diferente por chamada para o rate limit não atrapalhar os fluxos
  const post = (url: string, body: object, from = `10.0.${++ip}.1`) =>
    request(app.getHttpServer())
      .post(url)
      .set('X-Forwarded-For', from)
      .send(body);

  const login = async (address: string, password = PASSWORD) => {
    const res = await post('/auth/login', { email: address, password });
    return (res.body as { access_token?: string }).access_token;
  };

  const me = (token: string) =>
    request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

  const tokenFrom = (text: string) => /#token=([\w-]+)/.exec(text)![1];

  async function resetTokenFor(address: string) {
    const before = sent.length;
    await post('/auth/forgot-password', { email: address }).expect(200);
    // o envio acontece depois da resposta
    for (let i = 0; i < 50 && sent.length === before; i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return tokenFrom(sent[sent.length - 1].text);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({
        enabled: true,
        send: (message: MailMessage) => {
          sent.push(message);
          return Promise.resolve();
        },
      })
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.set('trust proxy', 1);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    const passwordHash = await bcrypt.hash(PASSWORD, 10);
    for (const [name, roleName] of [
      ['secretaria', 'Secretaria'],
      ['reset', 'Secretaria'],
      ['coord', 'Coordenador de Pastoral'],
    ]) {
      const role = await prisma.role.upsert({
        where: { name: roleName },
        update: {},
        create: { name: roleName, isBase: true },
      });
      if (!pastoralId) {
        const pastoral = await prisma.pastoralGroup.create({
          data: { name: `E2E ${RUN}`, slug: `e2e-${RUN}` },
        });
        pastoralId = pastoral.id;
      }
      await prisma.user.create({
        data: {
          name,
          email: email(name),
          passwordHash,
          roleId: role.id,
          pastoralGroupId: name === 'coord' ? pastoralId : null,
        },
      });
    }
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: `.${RUN}@e2e.test` } },
      select: { id: true },
    });
    const ids = users.map((u) => u.id);
    await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });
    await prisma.coordinatorInvite.deleteMany({
      where: { pastoralGroupId: pastoralId },
    });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.pastoralGroup.delete({ where: { id: pastoralId } });
    await app.close();
  });

  describe('recuperação de senha', () => {
    it('responde igual para e-mail que existe e que não existe', async () => {
      const a = await post('/auth/forgot-password', { email: email('reset') });
      const b = await post('/auth/forgot-password', { email: email('nada') });
      expect(a.status).toBe(200);
      expect(b.body).toEqual(a.body);
    });

    it('uso único, mesmo com duas requisições juntas, e encerra a sessão', async () => {
      const oldSession = (await login(email('reset')))!;
      const token = await resetTokenFor(email('reset'));
      const body = { token, newPassword: 'outraSenha1' };

      const results = await Promise.all([
        post('/auth/reset-password', body),
        post('/auth/reset-password', body),
      ]);

      expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
      await me(oldSession).expect(401);
      const newSession = await login(email('reset'), 'outraSenha1');
      await me(newSession!).expect(200);
    });

    it('recusa token vencido', async () => {
      const token = await resetTokenFor(email('reset'));
      await prisma.passwordResetToken.updateMany({
        where: { usedAt: null, user: { email: email('reset') } },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await post('/auth/reset-password', {
        token,
        newPassword: 'outraSenha2',
      }).expect(400);
    });

    it('limita por e-mail e por IP sem bloquear os outros', async () => {
      const target = { email: email('limite') };
      for (let i = 0; i < 3; i++) {
        await post('/auth/forgot-password', target).expect(200);
      }
      await post('/auth/forgot-password', target).expect(429);

      for (let i = 0; i < 10; i++) {
        await post(
          '/auth/forgot-password',
          { email: email(`ip${i}`) },
          '172.16.0.1',
        ).expect(200);
      }
      const extra = { email: email('ip-extra') };
      await post('/auth/forgot-password', extra, '172.16.0.1').expect(429);
      await post('/auth/forgot-password', extra, '172.16.0.2').expect(200);
    });
  });

  describe('convite de coordenador', () => {
    let secretaria: string;

    const createInvite = (token: string, body: object = {}) =>
      post('/coordinator-invites', {
        pastoralGroupId: pastoralId,
        ...body,
      }).set('Authorization', `Bearer ${token}`);

    beforeAll(async () => {
      secretaria = (await login(email('secretaria')))!;
    });

    it('Coordenador recebe 403', async () => {
      const coord = (await login(email('coord')))!;
      await createInvite(coord).expect(403);
    });

    it('fluxo completo: não reutiliza e não vaza o token na auditoria', async () => {
      const created = await createInvite(secretaria).expect(201);
      const { id, link } = created.body as { id: string; link: string };
      const token = tokenFrom(link);
      const guest = { token, name: 'Nova', email: email('nova') };

      await post('/coordinator-invites/validate', { token }).expect(200, {
        pastoralGroupName: `E2E ${RUN}`,
      });
      // campo extra é rejeitado
      await post('/coordinator-invites/accept', {
        ...guest,
        password: PASSWORD,
        pastoralGroupId: 999,
      }).expect(400);
      // e-mail já cadastrado não consome o convite
      await post('/coordinator-invites/accept', {
        ...guest,
        email: email('coord'),
        password: PASSWORD,
      }).expect(409);
      await post('/coordinator-invites/accept', {
        ...guest,
        password: PASSWORD,
      }).expect(201);
      await post('/coordinator-invites/accept', {
        ...guest,
        email: email('outra'),
        password: PASSWORD,
      }).expect(400);

      const user = await prisma.user.findUniqueOrThrow({
        where: { email: email('nova') },
        include: { role: true },
      });
      expect(user.role.name).toBe('Coordenador de Pastoral');
      expect(user.pastoralGroupId).toBe(pastoralId);

      // o log do POST é gravado sem await
      await new Promise((r) => setTimeout(r, 300));
      const logs = await prisma.auditLog.findMany({ where: { entityId: id } });
      expect(logs).toHaveLength(2);
      expect(JSON.stringify(logs)).not.toContain(token);
      expect(JSON.stringify(logs)).not.toContain('tokenHash');
    });

    it('e-mail preso ao convite e convite cancelado', async () => {
      const created = await createInvite(secretaria, {
        email: email('presa'),
      }).expect(201);
      const { id, link } = created.body as { id: string; link: string };
      const body = {
        token: tokenFrom(link),
        name: 'X',
        email: email('diferente'),
        password: PASSWORD,
      };

      await post('/coordinator-invites/accept', body).expect(400);
      await request(app.getHttpServer())
        .delete(`/coordinator-invites/${id}`)
        .set('Authorization', `Bearer ${secretaria}`)
        .expect(200);
      await post('/coordinator-invites/accept', {
        ...body,
        email: email('presa'),
      }).expect(400);
    });
  });
});
