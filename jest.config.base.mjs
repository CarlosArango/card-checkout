/** @type {import('jest').Config} */
export default {
  // A crashing watchman makes Jest exit 0 without running tests; the node crawler is deterministic.
  watchman: false,
  collectCoverage: true,
  coverageReporters: ['text-summary', 'lcov'],
  coverageThreshold: {
    global: { lines: 80, branches: 80, functions: 80, statements: 80 },
  },
};
