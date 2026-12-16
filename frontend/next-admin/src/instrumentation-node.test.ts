import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateEnvOrExit } from './instrumentation-node';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function run(value: string) {
  vi.stubEnv('NEST_API_URL', value);
  const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  validateEnvOrExit();
  return exit;
}

describe('validateEnvOrExit', () => {
  it.each(['', 'api:3000'])('encerra com %j', (value) => {
    expect(run(value)).toHaveBeenCalledWith(1);
  });

  it('segue com URL válida', () => {
    expect(run('http://api:3000')).not.toHaveBeenCalled();
  });
});