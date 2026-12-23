import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../common/decorators/normalize-email.decorator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'secretaria@paroquia.org' })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(180)
  email!: string;
}
