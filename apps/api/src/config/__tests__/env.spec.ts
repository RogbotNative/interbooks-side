import { LOCAL_ADMIN_WEB_URL, loadEnv } from '../env';

/** Obviously fake values: tests never use real connection lines or secrets. */
const FAKE_DB_URL = 'postgresql://user:not-a-password@db.example.invalid:6543/postgres';
const FAKE_SECRET = 'x'.repeat(40);
const PRODUCTION = {
  NODE_ENV: 'production',
  DATABASE_URL: FAKE_DB_URL,
  AUTH_SECRET: FAKE_SECRET,
  ADMIN_WEB_URL: 'https://admin.bookz.example',
};

describe('loadEnv', () => {
  it('applies safe defaults when nothing is set', () => {
    expect(loadEnv({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      CORS_ORIGINS: [],
      APP_VERSION: 'dev',
      ADMIN_WEB_URL: LOCAL_ADMIN_WEB_URL,
    });
  });

  it('treats empty values from a copied .env.example as unset', () => {
    expect(
      loadEnv({
        NODE_ENV: '',
        PORT: '',
        CORS_ORIGINS: '',
        APP_VERSION: '',
        DATABASE_URL: '',
        AUTH_SECRET: '',
        ADMIN_WEB_URL: '',
      }),
    ).toEqual(loadEnv({}));
  });

  it('parses a full configuration', () => {
    expect(
      loadEnv({
        ...PRODUCTION,
        PORT: '8080',
        CORS_ORIGINS: 'https://admin.bookz.example, http://localhost:5173',
        APP_VERSION: '1.4.0',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      CORS_ORIGINS: ['https://admin.bookz.example', 'http://localhost:5173'],
      APP_VERSION: '1.4.0',
      DATABASE_URL: FAKE_DB_URL,
      AUTH_SECRET: FAKE_SECRET,
      ADMIN_WEB_URL: 'https://admin.bookz.example',
    });
  });

  it('lets dev and tests boot without a database or an auth secret', () => {
    const env = loadEnv({ NODE_ENV: 'test' });
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.AUTH_SECRET).toBeUndefined();
  });

  it.each([
    ['a non-numeric PORT', { PORT: 'abc' }, 'PORT'],
    ['a PORT above 65535', { PORT: '70000' }, 'PORT'],
    ['PORT 0', { PORT: '0' }, 'PORT'],
    ['a fractional PORT', { PORT: '3000.5' }, 'PORT'],
    ['a misspelt NODE_ENV', { NODE_ENV: 'prodution' }, 'NODE_ENV'],
    ['a CORS origin without a scheme', { CORS_ORIGINS: 'admin.bookz.example' }, 'CORS_ORIGINS'],
    ['a non-http CORS origin', { CORS_ORIGINS: 'ftp://files.bookz.example' }, 'CORS_ORIGINS'],
    [
      'a non-postgres DATABASE_URL',
      { DATABASE_URL: 'mysql://db.example.invalid/x' },
      'DATABASE_URL',
    ],
    ['an AUTH_SECRET under 32 characters', { AUTH_SECRET: 'x'.repeat(31) }, 'AUTH_SECRET'],
    [
      'an ADMIN_WEB_URL without a scheme',
      { ADMIN_WEB_URL: 'admin.bookz.example' },
      'ADMIN_WEB_URL',
    ],
    ['production without DATABASE_URL', { ...PRODUCTION, DATABASE_URL: '' }, 'DATABASE_URL'],
    ['production without AUTH_SECRET', { ...PRODUCTION, AUTH_SECRET: '' }, 'AUTH_SECRET'],
    ['production without ADMIN_WEB_URL', { ...PRODUCTION, ADMIN_WEB_URL: '' }, 'ADMIN_WEB_URL'],
    [
      'an http ADMIN_WEB_URL in production',
      { ...PRODUCTION, ADMIN_WEB_URL: 'http://admin.bookz.example' },
      'ADMIN_WEB_URL',
    ],
  ])('rejects %s', (_label, source, variable) => {
    expect(() => loadEnv(source)).toThrow(/^Invalid environment configuration: /);
    expect(() => loadEnv(source)).toThrow(variable);
  });

  it.each([
    ['PORT', { PORT: 'hunter2-not-a-port' }],
    ['AUTH_SECRET', { AUTH_SECRET: 'hunter2' }],
    ['DATABASE_URL', { DATABASE_URL: 'mysql://user:hunter2@db.example.invalid/x' }],
  ])('never echoes an offending %s value (it could be a secret)', (_name, source) => {
    expect(() => loadEnv(source)).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('hunter2') }),
    );
  });
});
