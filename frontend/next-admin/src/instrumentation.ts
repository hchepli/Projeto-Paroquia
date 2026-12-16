// Roda uma vez quando o servidor sobe (não roda no `next build`).
export async function register() {
  // O import condicional mantém o process.exit fora do bundle edge.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { validateEnvOrExit } = await import('./instrumentation-node');
    validateEnvOrExit();
  }
}