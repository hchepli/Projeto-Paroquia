// src/events/dto/create-event.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { FaqItemDto } from '../../sacraments/dto/create-sacrament.dto';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// ---- Compatibilidade com multipart/form-data (tudo chega como string) ----
// Em JSON os valores já vêm tipados e passam direto.

/** "" ou "null" -> null (limpar o campo). */
const emptyToNull = ({ value }: { value: unknown }) =>
  value === '' || value === 'null' ? null : value;

/** "12" -> 12; "" ou "null" -> null. */
const toNullableInt = ({ value }: { value: unknown }) => {
  if (value === '' || value === 'null') return null;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    return Number(value);
  }
  return value;
};

/** "1,2" | "[1,2]" | campo repetido (["1","2"]) -> [1, 2]. */
const toIdArray = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return [];
    if (text.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(text);
        return Array.isArray(parsed) ? (parsed as unknown[]) : value;
      } catch {
        return value;
      }
    }
    return text.split(',').map((s) => Number(s.trim()));
  }
  if (Array.isArray(value)) {
    return (value as unknown[]).map((v) =>
      typeof v === 'string' && v.trim() !== '' ? Number(v) : v,
    );
  }
  return value;
};

/** String JSON '[{"question":"..","answer":".."}]' -> instâncias de FaqItemDto. "" ou "null" -> null. */
const parseFaq = ({ value }: { value: unknown }): unknown => {
  if (value === '' || value === 'null') return null;
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value.replace(/^\uFEFF/, '').trim());
      return Array.isArray(parsed)
        ? plainToInstance(FaqItemDto, parsed as Record<string, unknown>[])
        : parsed;
    } catch {
      return value; // IsArray recusa com mensagem clara
    }
  }
  return value;
};

export class CreateEventDto {
  @ApiProperty({
    description: 'Nome do evento',
    example: 'Festa Junina 2026',
    maxLength: 150,
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({
    description:
      'Slug (minúsculas, números e hífens). Se omitido é gerado do nome, com sufixo -2, -3... em colisão. ' +
      'Se informado e já existir: 409.',
    example: 'festa-junina-2026',
    maxLength: 180,
  })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'O slug deve conter apenas letras minúsculas, números e hífens (ex: festa-junina-2026).',
  })
  slug?: string;

  @ApiPropertyOptional({ description: 'Descrição do evento' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({
    description: 'Data de início (ISO 8601)',
    example: '2026-06-20T18:00:00.000Z',
  })
  @IsISO8601({ strict: true })
  @IsNotEmpty()
  startDate!: string;

  @ApiPropertyOptional({
    description:
      'Data de fim (ISO 8601). Deve ser >= início (validado no service). null limpa o campo.',
    example: '2026-06-20T23:00:00.000Z',
    nullable: true,
  })
  @Transform(emptyToNull)
  @IsOptional()
  @IsISO8601({ strict: true })
  endDate?: string | null;

  @ApiProperty({
    description: 'Local do evento',
    example: 'Salão Paroquial',
    maxLength: 180,
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  location!: string;

  @ApiPropertyOptional({
    description:
      'Missa correlacionada (RN002). Em PATCH, null remove o vínculo (UC018). Em multipart: "null" ou vazio.',
    nullable: true,
  })
  @Transform(toNullableInt)
  @IsOptional()
  @IsInt()
  massId?: number | null;

  @ApiPropertyOptional({
    description: 'Categoria (deve ser do tipo EVENT). Em PATCH, null remove.',
    nullable: true,
  })
  @Transform(toNullableInt)
  @IsOptional()
  @IsInt()
  categoryId?: number | null;

  @ApiPropertyOptional({
    type: [Number],
    description:
      'Pastorais participantes (RN017). Em PATCH, substitui o conjunto atual. ' +
      'Em multipart: "1,2", "[1,2]" ou campo repetido.',
    example: [1, 2],
  })
  @Transform(toIdArray)
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  pastoralGroupIds?: number[];

  @ApiPropertyOptional({
    type: [FaqItemDto],
    nullable: true,
    description:
      'Perguntas frequentes (mesmo formato do Sacramento). Em PATCH, substitui a lista; null ou [] limpa. ' +
      'Em multipart: string JSON.',
  })
  @Transform(parseFaq)
  @IsOptional()
  @IsArray({
    message:
      'faq deve ser uma lista (em JSON válido) de itens { question, answer }',
  })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => FaqItemDto)
  faq?: FaqItemDto[] | null;
}
