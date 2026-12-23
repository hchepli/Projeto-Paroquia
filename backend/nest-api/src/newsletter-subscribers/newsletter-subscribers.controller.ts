import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CreateNewsletterSubscriberDto } from './dto/create-newsletter-subscriber.dto';
import { NewsletterSubscribersService } from './newsletter-subscribers.service';

// LGPD: sem @Auditable de propósito (o log copiaria o e-mail).
@ApiBearerAuth()
@Controller('newsletter-subscribers')
export class NewsletterSubscribersController {
  constructor(private readonly service: NewsletterSubscribersService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) // RNF017
  @Post()
  create(@Body() dto: CreateNewsletterSubscriberDto) {
    return this.service.create(dto);
  }

  @Roles('Admin Geral', 'Secretaria')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.service.findAll(query);
  }

  @Roles('Admin Geral', 'Secretaria')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
