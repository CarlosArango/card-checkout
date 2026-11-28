import base from '../../jest.config.base.mjs';

/** @type {import('jest').Config} */
export default {
  ...base,
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  globalSetup: '<rootDir>/src/test/global-setup.ts',
  transform: { '^.+\\.ts$': 'ts-jest' },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.port.ts',
    '!src/**/index.ts',
    '!src/**/*.test.ts',
    '!src/test/**',
    '!src/main.ts',
    '!src/migrate.ts',
    '!src/lambda.ts',
    '!src/migrate-lambda.ts',
  ],
};
