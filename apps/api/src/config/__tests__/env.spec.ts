import { loadEnv } from '../env';

describe('loadEnv', () => {
  it('applies safe defaults when nothing is set', () => {
    expect(loadEnv({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      CORS_ORIGINS: [],
      APP_VERSION: 'dev',
    });
  });

  it('treats empty values from a copied .env.example as unset', () => {
    expect(loadEnv({ NODE_ENV: '', PORT: '', CORS_ORIGINS: '', APP_VERSION: '' })).toEqual(
      loadEnv({}),
    );
  });

  it('parses a full configuration', () => {
    expect(
      loadEnv({
        NODE_ENV: 'production',
        PORT: '8080',
        CORS_ORIGINS: 'https://admin.bookz.example, http://localhost:5173',
        APP_VERSION: '1.4.0',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      CORS_ORIGINS: ['https://admin.bookz.example', 'http://localhost:5173'],
      APP_VERSION: '1.4.0',
    });
  });

  it.each([
    ['a non-numeric PORT', { PORT: 'abc' }, 'PORT'],
    ['a PORT above 65535', { PORT: '70000' }, 'PORT'],
    ['PORT 0', { PORT: '0' }, 'PORT'],
    ['a fractional PORT', { PORT: '3000.5' }, 'PORT'],
    ['a misspelt NODE_ENV', { NODE_ENV: 'prodution' }, 'NODE_ENV'],
    ['a CORS origin without a scheme', { CORS_ORIGINS: 'admin.bookz.example' }, 'CORS_ORIGINS'],
    ['a non-http CORS origin', { CORS_ORIGINS: 'ftp://files.bookz.example' }, 'CORS_ORIGINS'],
  ])('rejects %s', (_label, source, variable) => {
    expect(() => loadEnv(source)).toThrow(/^Invalid environment configuration: /);
    expect(() => loadEnv(source)).toThrow(variable);
  });

  it('never echoes the offending value (it could be a secret)', () => {
    expect(() => loadEnv({ PORT: 'hunter2-not-a-port' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('hunter2') }),
    );
  });
});
