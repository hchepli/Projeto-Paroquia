import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CONTACT_MESSAGE_RECEIVED,
  ContactMessagesService,
} from './contact-messages.service';

describe('ContactMessagesService', () => {
  const contactMessage = {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  };
  const service = new ContactMessagesService({
    contactMessage,
  } as unknown as PrismaService);

  beforeEach(() => jest.resetAllMocks());

  it('grava e não devolve os dados enviados', async () => {
    const dto = { name: 'Ana', email: 'ana@x.com', message: 'Olá, tudo bem?' };
    await expect(service.create(dto)).resolves.toEqual({
      message: CONTACT_MESSAGE_RECEIVED,
    });
    expect(contactMessage.create).toHaveBeenCalledWith({ data: dto });
  });

  it('mantém a data da primeira leitura', async () => {
    const row = { id: '1', readAt: new Date() };
    contactMessage.findUnique.mockResolvedValue(row);
    await expect(service.markAsRead('1')).resolves.toBe(row);
    expect(contactMessage.update).not.toHaveBeenCalled();
  });

  it('404 ao remover mensagem que não existe', async () => {
    contactMessage.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove('1')).rejects.toBeInstanceOf(NotFoundException);
  });
});
