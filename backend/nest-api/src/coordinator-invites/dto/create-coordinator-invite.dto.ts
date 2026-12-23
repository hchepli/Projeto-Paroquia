import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsInt,
  IsOptional,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { NormalizeEmail } from '../../common/decorators/normalize-email.decorator';

export class CreateCoordinatorInviteDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  pastoralGroupId!: number;

  @ApiPropertyOptional({
    description: 'Se preenchido, só este e-mail pode se cadastrar.',
  })
  @IsOptional()
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(180)
  email?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 7, default: 3 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  validDays?: number;
}
