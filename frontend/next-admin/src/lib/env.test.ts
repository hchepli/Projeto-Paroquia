import { describe, expect, it } from 'vitest';
import { parseNestApiUrl } from './env';

describe('parseNestApiUrl', () => {
  it.each([undefined, '', '   '])('recusa ausente (%j)', (value) => {
    expect(() => parseNestApiUrl(value)).toThrow('não está configurada');
  });

  it.each([
    'api:3000',
    'ftp://api:3000',
    'http://',
    'http://api:abc',
    'http://user:senha@api:3000',
    'http://api:3000/api',
    'http://api:3000?x=1',
    'http://api:3000#x',
  ])('recusa %s', (value) => {
    expect(() => parseNestApiUrl(value)).toThrow('NEST_API_URL inválida');
  });

  it.each(['http://api:3000', 'http://api:3000/', ' http://api:3000// '])(
    'aceita e normaliza %j',
    (value) => {
      expect(parseNestApiUrl(value)).toBe('http://api:3000');
    },
  );
});