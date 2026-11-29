import '@testing-library/jest-dom';
import { toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

// Some tests run in the node environment, where there is no browser storage.
afterEach(() => {
  if (typeof window !== 'undefined') localStorage.clear();
});
