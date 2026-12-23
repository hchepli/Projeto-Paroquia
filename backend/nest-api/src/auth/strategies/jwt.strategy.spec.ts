import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const config = { getOrThrow: () => 'x'.repeat(32) };
  let prisma: { user: { findUnique: jest.Mock } };
  let strategy: JwtStrategy;

  beforeEach(() => {
    prisma = { user: { findUnique: jest.fn() } };
    strategy = new JwtStrategy(config as any, prisma as any);
  });

  const payload = { sub: 'u1', email: 'a@a.com' };

  it('rejeita usuário inexistente', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita usuário INACTIVE mesmo com token válido', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', status: 'INACTIVE' });
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('devolve cargo e pastoral ATUAIS do banco, não do token', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@a.com',
      status: 'ACTIVE',
      roleId: 3,
      pastoralGroupId: 7,
      role: { name: 'Coordenador de Pastoral' },
    });

    expect(await strategy.validate(payload)).toEqual({
      userId: 'u1',
      email: 'a@a.com',
      roleId: 3,
      roleName: 'Coordenador de Pastoral',
      pastoralGroupId: 7,
    });
  });

  const active = {
    id: 'u1',
    email: 'a@a.com',
    status: 'ACTIVE',
    roleId: 1,
    pastoralGroupId: null,
    role: { name: 'Secretaria' },
  };
  const changedAt = new Date('2026-12-23T12:00:00.000Z');

  it('rejeita token emitido antes da troca de senha', async () => {
    prisma.user.findUnique.mockResolvedValue({
      ...active,
      passwordChangedAt: changedAt,
    });
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('aceita token emitido depois da troca de senha', async () => {
    prisma.user.findUnique.mockResolvedValue({
      ...active,
      passwordChangedAt: changedAt,
    });
    await expect(
      strategy.validate({ ...payload, pwv: changedAt.getTime() }),
    ).resolves.toMatchObject({ userId: 'u1' });
  });
});
