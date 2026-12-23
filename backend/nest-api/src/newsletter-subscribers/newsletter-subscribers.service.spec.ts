import { PrismaService } from '../prisma/prisma.service';
import {
  NEWSLETTER_SUBSCRIBED,
  NewsletterSubscribersService,
} from './newsletter-subscribers.service';

describe('NewsletterSubscribersService', () => {
  it('é idempotente por e-mail', async () => {
    const upsert = jest.fn();
    const service = new NewsletterSubscribersService({
      newsletterSubscriber: { upsert },
    } as unknown as PrismaService);

    await expect(service.create({ email: 'ana@x.com' })).resolves.toEqual({
      message: NEWSLETTER_SUBSCRIBED,
    });
    expect(upsert).toHaveBeenCalledWith({
      where: { email: 'ana@x.com' },
      create: { email: 'ana@x.com' },
      update: {},
    });
  });
});
