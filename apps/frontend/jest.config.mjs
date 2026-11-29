import base from '../../jest.config.base.mjs';

/** @type {import('jest').Config} */
export default {
  ...base,
  testEnvironment: '<rootDir>/src/test/jsdom-with-fetch.cjs',
  globals: { __API_URL__: 'http://api.test/api/v1', __DEV__: false, __PAYMENT__: { kind: 'fake' } },
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.test.json' }] },
  moduleNameMapper: { '\\.css$': '<rootDir>/src/test/style-stub.ts' },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/test/**',
    '!src/main.tsx',
    '!src/design-system/preview/**',
  ],
};
