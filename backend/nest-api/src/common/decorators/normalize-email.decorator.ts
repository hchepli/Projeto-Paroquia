import { Transform } from 'class-transformer';

/** trim + lowercase. Usar no CreateUserDto E no LoginDto (precisam normalizar igual). */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
