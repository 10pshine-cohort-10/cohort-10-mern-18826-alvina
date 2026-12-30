module.exports = {
  testEnvironment: 'jest-environment-jsdom',
  roots: ['<rootDir>/test'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.js'],
  // CSS files Jest nahi samajhta, unki jagah khaali object
  moduleNameMapper: { '\\.css$': '<rootDir>/test/styleMock.cjs' },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/main.jsx'],
  coverageReporters: ['text', 'lcov'],
}
