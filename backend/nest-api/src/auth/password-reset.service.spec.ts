import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FORGOT_MESSAGE,
  INVALID_RESET_MESSAGE,
  PasswordResetService,
} from './password-reset.service';
import { hashToken } from '../common/utils/token.util';

jest.mock('bcrypt', () => ({ hash: jest.fn().mockResolvedValue('novo-hash') }));

const user = { id: 'u1', name: 'Ana', email: 'ana@x.com', status: 'ACTIVE' };

describe('PasswordResetService', () => {
  let prisma: any;
  let mail: { enabled: boolean; send: jest.Mock };
  let service: PasswordResetService;

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn(), update: jest.fn() },
      passwordResetToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn(),
        findUniqueOrThrow: jest
          .fn()
          .mockResolvedValue({ userId: 'u1', user: { status: 'ACTIVE' } }),
      },
      $queryRaw: jest.fn(),
    };
    prisma.$transaction = jest.fn((cb: any) => cb(prisma));
    mail = { enabled: true, send: jest.fn() };
    const config = {
      getOrThrow: () => 'http://admin.local/',
    } as unknown as ConfigService;
    service = new PasswordResetService(prisma, mail, config);
  });

  it('envia link com token no fragmento e grava só o hash', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    await service.sendResetLink(user.email);

    const { text } = mail.send.mock.calls[0][0];
    const [, token] = /redefinir-senha#token=([\w-]+)/.exec(text) ?? [];
    const { data } = prisma.passwordResetToken.create.mock.calls[0][0];
    expect(data.tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(data)).not.toContain(token);
    expect(text).toContain('30 minutos');
  });

  it.each([null, { ...user, status: 'INACTIVE' }])(
    'não envia para e-mail inexistente ou inativo',
    async (found) => {
      prisma.user.findUnique.mockResolvedValue(found);
      await service.sendResetLink(user.email);
      expect(mail.send).not.toHaveBeenCalled();
      expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    },
  );

  it('com e-mail desligado não cria token', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    mail.enabled = false;
    await service.sendResetLink(user.email);
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
  });

  it('responde sempre igual, mesmo se o envio falhar', () => {
    prisma.user.findUnique.mockRejectedValue(new Error('banco fora'));
    expect(service.forgotPassword('a@a.com')).toEqual({
      message: FORGOT_MESSAGE,
    });
  });

  it('troca a senha e marca a data da troca', async () => {
    await service.resetPassword('tok', 'nova12345');
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: {
        passwordHash: 'novo-hash',
        passwordChangedAt: expect.any(Date),
      },
    });
  });

  it('recusa token usado ou vencido sem alterar a senha', async () => {
    prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.resetPassword('tok', 'nova12345')).rejects.toThrow(
      INVALID_RESET_MESSAGE,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('recusa usuário inativado depois do pedido', async () => {
    prisma.passwordResetToken.findUniqueOrThrow.mockResolvedValue({
      userId: 'u1',
      user: { status: 'INACTIVE' },
    });
    await expect(service.resetPassword('tok', 'nova12345')).rejects.toThrow(
      BadRequestException,
    );
  });
});
