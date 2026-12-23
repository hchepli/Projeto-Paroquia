import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';
import { SmtpMailService } from './smtp-mail.service';
import { DisabledMailService } from './disabled-mail.service';

@Module({
  providers: [
    {
      provide: MailService,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get<string>('MAIL_PROVIDER') === 'smtp'
          ? new SmtpMailService(config)
          : new DisabledMailService(),
    },
  ],
  exports: [MailService],
})
export class MailModule {}
