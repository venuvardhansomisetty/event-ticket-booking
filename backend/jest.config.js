/** @type {import('jest').Config} */
module.exports = {
  // Compile TypeScript test and source files on the fly during tests
  preset: 'ts-jest',
  // Our API runs in Node.js, not in a browser DOM
  testEnvironment: 'node',
  // Only scan the tests/ directory for test suites
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  // Measure coverage on business/app code; skip server startup and seed scripts
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/server.ts',
    '!src/seed.ts',
  ],
  coverageDirectory: 'coverage',
  // Reset mock call history before every test so tests cannot leak state
  clearMocks: true,
};
