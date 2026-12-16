import { getNestApiUrl } from './lib/env';

export function validateEnvOrExit() {
  try {
    getNestApiUrl();
  } catch (error) {
    console.error(`[boot] ${(error as Error).message}`);
    process.exit(1);
  }
}