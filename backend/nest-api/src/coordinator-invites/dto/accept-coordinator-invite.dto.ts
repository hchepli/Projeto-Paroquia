import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../common/decorators/normalize-email.decorator';
import { StrongPassword } from '../../common/decorators/strong-password.decorator';
import { Trim } from '../../common/decorators/trim.decorator';
import { InviteTokenDto } from './invite-token.dto';

// Cargo e pastoral NÃO existem aqui de propósito: vêm do convite.
export class AcceptCoordinatorInviteDto extends InviteTokenDto {
  @ApiProperty({ maxLength: 150 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiProperty()
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(180)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @StrongPassword()
  password!: string;
}
