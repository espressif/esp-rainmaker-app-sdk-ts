/** @type {import('ts-jest').JestConfigWithTsJest} **/

export default {
  preset: "ts-jest",
  testEnvironment: "node",
  displayName: "@espressif/rainmaker-base-sdk",
  testMatch: ["<rootDir>/__tests__/**/*.(spec|test).[jt]s?(x)"],
  setupFiles: ["<rootDir>/jest.setup.ts"],
  // The CI runner is small and shared: with the default worker count (cores - 1)
  // every worker type-checks the full src graph with coverage on, which starves
  // CPU and lets the kernel OOM-kill workers. Two workers finish in the same
  // wall time locally and keep peak memory bounded.
  maxWorkers: 2,
  // Recycle a worker whose heap grows past this between test files, so a
  // leaky suite cannot push the runner into swap.
  workerIdleMemoryLimit: "512MB",
  reporters: [
    "default",
    [
      "jest-junit",
      {
        outputDirectory: "./",
        outputName: "junit.xml",
        suiteName: "jest tests",
        classNameTemplate: "{classname}",
        titleTemplate: "{title}",
        ancestorSeparator: " > ",
        usePathForSuiteName: true,
      },
    ],
  ],
  collectCoverage: true,
  coverageDirectory: "coverage",
  coverageReporters: [
    "text",
    "lcov",
    "json-summary",
    ["cobertura", { file: "cobertura-coverage.xml" }],
  ],
  collectCoverageFrom: [
    "src/**/*.{js,jsx,ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/*.test.{js,jsx,ts,tsx}",
    "!src/**/index.{js,jsx,ts,tsx}",
    "!src/proto/**/*",
  ],
};
