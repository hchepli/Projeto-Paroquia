// Fixa o ambiente ANTES de o AppModule carregar. Sempre o banco descartável
// (npm run db:test:up): o .env local não sobrescreve estas variáveis.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  'postgresql://paroquia:paroquia@localhost:5433/paroquia_test';
process.env.JWT_SECRET = 'e2e-secret-e2e-secret-e2e-secret-123456';
process.env.STORAGE_PROVIDER = 'cloudinary';
process.env.CLOUDINARY_CLOUD_NAME = 'fake';
process.env.CLOUDINARY_API_KEY = 'fake';
process.env.CLOUDINARY_API_SECRET = 'fake';
process.env.MAIL_PROVIDER = 'disabled';
process.env.ADMIN_URL = 'http://localhost:3001';
process.env.LOG_LEVEL = 'fatal';
