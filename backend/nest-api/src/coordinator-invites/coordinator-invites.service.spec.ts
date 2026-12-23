import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  CoordinatorInvitesService,
  inviteStatus,
} from './coordinator-invites.service';
import { sanitize } from '../audit-logs/interceptors/audit.interceptor';

jest.mock('bcrypt', () => ({ hash: jest.fn().mockResolvedValue('hash') }));

const dto = {
  token: 'tok',
  name: 'Bia',
  email: 'bia@x.com',
  password: 'senha12345',
};

describe('CoordinatorInvitesService', () => {
  let prisma: any;
  let audit: { create: jest.Mock };
  let service: CoordinatorInvitesService;

  beforeEach(() => {
    prisma = {
      pastoralGroup: { findUnique: jest.fn() },
      coordinatorInvite: {
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'i1',
          email: null,
          createdById: 'admin',
          pastoralGroupId: 7,
        }),
      },
      role: { findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 3 }) },
      user: { create: jest.fn().mockResolvedValue({ id: 'novo' }) },
    };
    prisma.$transaction = jest.fn((cb: any) => cb(prisma));
    audit = { create: jest.fn() };
    const config = { getOrThrow: () => 'http://admin.local' };
    service = new CoordinatorInvitesService(
      prisma,
      config as any,
      audit as any,
    );
  });

  it('gera link e não grava o token puro nem o envia para a auditoria', async () => {
    prisma.pastoralGroup.findUnique.mockResolvedValue({
      id: 7,
      name: 'Liturgia',
    });
    prisma.coordinatorInvite.create.mockResolvedValue({ id: 'i1' });

    const result = await service.create({ pastoralGroupId: 7 }, 'admin');
    const token = result.link.split('#token=')[1];
    const { data } = prisma.coordinatorInvite.create.mock.calls[0][0];

    expect(JSON.stringify(data)).not.toContain(token);
    expect(JSON.stringify(sanitize(result))).not.toContain(token);
  });

  it('cria o coordenador com cargo e pastoral do convite', async () => {
    await service.accept(dto);

    expect(prisma.user.create.mock.calls[0][0].data).toMatchObject({
      roleId: 3,
      pastoralGroupId: 7,
    });
    expect(audit.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'admin',
        newData: expect.objectContaining({ acceptedUserId: 'novo' }),
      }),
    );
  });

  it('recusa e-mail diferente do convite', async () => {
    prisma.coordinatorInvite.findUniqueOrThrow.mockResolvedValue({
      email: 'outra@x.com',
    });
    await expect(service.accept(dto)).rejects.toThrow(BadRequestException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('e-mail já cadastrado vira 409', async () => {
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('x', {
        code: 'P2002',
        clientVersion: 't',
      }),
    );
    await expect(service.accept(dto)).rejects.toThrow(ConflictException);
    expect(audit.create).not.toHaveBeenCalled();
  });

  it('calcula o status', () => {
    const future = new Date(Date.now() + 1000);
    const past = new Date(Date.now() - 1000);
    const base = { usedAt: null, revokedAt: null, expiresAt: future };
    expect(inviteStatus(base)).toBe('PENDING');
    expect(inviteStatus({ ...base, expiresAt: past })).toBe('EXPIRED');
    expect(inviteStatus({ ...base, revokedAt: past })).toBe('REVOKED');
    expect(inviteStatus({ ...base, usedAt: past })).toBe('USED');
  });
});
