import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { Auditable } from '../audit-logs/decorators/auditable.decorator';
import { ROLE_NAMES } from '../common/constrants/role-names.constants';
import { CoordinatorInvitesService } from './coordinator-invites.service';
import { CreateCoordinatorInviteDto } from './dto/create-coordinator-invite.dto';
import { InviteTokenDto } from './dto/invite-token.dto';
import { AcceptCoordinatorInviteDto } from './dto/accept-coordinator-invite.dto';

@ApiBearerAuth()
@Controller('coordinator-invites')
export class CoordinatorInvitesController {
  constructor(private readonly service: CoordinatorInvitesService) {}

  @Roles(ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA)
  @Auditable('CoordinatorInvite')
  @Post()
  create(
    @Body() dto: CreateCoordinatorInviteDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.create(dto, user.userId);
  }

  @Roles(ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA)
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // Cancelar mantém o registro (é UPDATE, não exclusão)
  @Roles(ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA)
  @Auditable('CoordinatorInvite', { action: 'UPDATE' })
  @Delete(':id')
  revoke(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.revoke(id);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('validate')
  validate(@Body() dto: InviteTokenDto) {
    return this.service.validate(dto.token);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('accept')
  accept(@Body() dto: AcceptCoordinatorInviteDto) {
    return this.service.accept(dto);
  }
}
