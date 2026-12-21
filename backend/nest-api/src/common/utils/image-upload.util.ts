// src/common/utils/image-upload.util.ts
import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

export interface UploadedFileLike {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size?: number;
}

// RNF008, 1ª barreira (o conteúdo real é validado no StorageService).
// Mesmos valores de Avisos/Fotos. Débito: Avisos ainda tem a própria cópia.
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const imageUpload = FileInterceptor('image', {
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new BadRequestException(
          `Tipo de arquivo não permitido: ${file.mimetype}. Use JPEG, PNG ou WEBP.`,
        ),
        false,
      );
    }
    callback(null, true);
  },
});
