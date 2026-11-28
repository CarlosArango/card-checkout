import base from '../../jest.config.base.mjs';

/** @type {import('jest').Config} */
export default {
  ...base,
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.port.ts',
    '!src/**/index.ts',
    '!src/**/*.test.ts',
    '!src/test/**',
  ],
};
