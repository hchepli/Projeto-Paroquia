import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactMessageDto } from './dto/create-contact-message.dto';

export const CONTACT_MESSAGE_RECEIVED =
  'Mensagem recebida. A secretaria vai ler e responder pelo e-mail informado.';

@Injectable()
export class ContactMessagesService {
  constructor(private readonly prismaService: PrismaService) {}

  /** Rota pública: não ecoa os dados enviados (LGPD). */
  async create(dto: CreateContactMessageDto) {
    await this.prismaService.contactMessage.create({
      data: { name: dto.name, email: dto.email, message: dto.message },
    });
    return { message: CONTACT_MESSAGE_RECEIVED };
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 10, search, order = 'desc' } = query;
    const where: Prisma.ContactMessageWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { message: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total, unread] = await Promise.all([
      this.prismaService.contactMessage.findMany({
        where,
        orderBy: { createdAt: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prismaService.contactMessage.count({ where }),
      this.prismaService.contactMessage.count({ where: { readAt: null } }),
    ]);

    return {
      data,
      total,
      unread,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Idempotente: mantém a data da primeira leitura. */
  async markAsRead(id: string) {
    const row = await this.prismaService.contactMessage.findUnique({
      where: { id },
    });
    if (!row) throw new NotFoundException('Mensagem não encontrada.');
    if (row.readAt) return row;
    return this.prismaService.contactMessage.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }

  async remove(id: string) {
    const { count } = await this.prismaService.contactMessage.deleteMany({
      where: { id },
    });
    if (!count) throw new NotFoundException('Mensagem não encontrada.');
    return { id };
  }
}
