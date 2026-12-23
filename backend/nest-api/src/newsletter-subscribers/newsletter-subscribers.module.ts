import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { NewsletterSubscribersController } from './newsletter-subscribers.controller';
import { NewsletterSubscribersService } from './newsletter-subscribers.service';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }])],
  controllers: [NewsletterSubscribersController],
  providers: [NewsletterSubscribersService],
})
export class NewsletterSubscribersModule {}
