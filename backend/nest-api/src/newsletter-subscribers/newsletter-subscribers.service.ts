import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNewsletterSubscriberDto } from './dto/create-newsletter-subscriber.dto';

export const NEWSLETTER_SUBSCRIBED =
  'E-mail cadastrado para receber as novidades da paróquia.';

@Injectable()
export class NewsletterSubscribersService {
  constructor(private readonly prismaService: PrismaService) {}

  /** Rota pública e idempotente: repetido tem a mesma resposta (não revela quem está inscrito). */
  async create({ email }: CreateNewsletterSubscriberDto) {
    await this.prismaService.newsletterSubscriber.upsert({
      where: { email },
      create: { email },
      update: {},
    });
    return { message: NEWSLETTER_SUBSCRIBED };
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 10, search, order = 'desc' } = query;
    const where: Prisma.NewsletterSubscriberWhereInput = search
      ? { email: { contains: search, mode: 'insensitive' } }
      : {};

    const [data, total] = await Promise.all([
      this.prismaService.newsletterSubscriber.findMany({
        where,
        orderBy: { createdAt: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prismaService.newsletterSubscriber.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** LGPD: descadastro a pedido. */
  async remove(id: string) {
    const { count } = await this.prismaService.newsletterSubscriber.deleteMany({
      where: { id },
    });
    if (!count) throw new NotFoundException('Inscrição não encontrada.');
    return { id };
  }
}
