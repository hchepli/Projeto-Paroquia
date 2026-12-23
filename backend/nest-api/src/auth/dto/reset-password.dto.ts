import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { StrongPassword } from '../../common/decorators/strong-password.decorator';

export class ResetPasswordDto {
  // Sem validar o formato: token errado recebe a mesma resposta de token vencido.
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  token!: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @StrongPassword()
  newPassword!: string;
}
