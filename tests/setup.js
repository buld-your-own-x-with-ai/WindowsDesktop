// Jest setup file
// Global test configuration and mocks

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  // Uncomment to ignore console.log statements in tests
  // log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Mock requestAnimationFrame for tests
global.requestAnimationFrame = (callback) => {
  setTimeout(callback, 0);
};

global.cancelAnimationFrame = (id) => {
  clearTimeout(id);
};