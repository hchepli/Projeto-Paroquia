import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { NormalizeEmail } from '../../common/decorators/normalize-email.decorator';
import { Trim } from '../../common/decorators/trim.decorator';

export class CreateContactMessageDto {
  @ApiProperty({ example: 'João da Silva', maxLength: 150 })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Matches(/^[^<>]*$/, { message: 'O nome contém caracteres inválidos.' })
  name!: string;

  @ApiProperty({ example: 'joao@example.com', maxLength: 180 })
  @NormalizeEmail()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(180)
  email!: string;

  // Texto puro: quem exibir deve escapar (o React já escapa). Não renderizar como HTML.
  @ApiProperty({ maxLength: 2000 })
  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;
}
