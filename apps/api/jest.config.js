const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// One SWC config for `nest build` and for Jest, so tests compile exactly like the app.
// `exclude` keeps tests out of `dist`; Jest must still transform them, so it's dropped here.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { $schema, exclude, ...swcOptions } = JSON.parse(
  readFileSync(join(__dirname, '.swcrc'), 'utf8'),
);

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\\.(spec|e2e-spec)\\.ts$',
  transform: {
    '^.+\\.ts$': ['@swc/jest', { ...swcOptions, swcrc: false }],
  },
  moduleNameMapper: {
    // Run shared packages from source so tests never depend on a stale build.
    '^@bookz/schemas$': '<rootDir>/../../../packages/schemas/src/index.ts',
    // ESM sources import siblings as './x.js'; map them back to the .ts file.
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
};
