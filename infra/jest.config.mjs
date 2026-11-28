import base from '../jest.config.base.mjs';

/** @type {import('jest').Config} */
export default {
  ...base,
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  collectCoverageFrom: ['lib/**/*.ts'],
};
