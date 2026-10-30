import { defineConfig } from 'vitest/config';

// Coverage floor = today's numbers. Raise it when tests grow; never lower it.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    sequence: { shuffle: true },
    coverage: {
      enabled: true,
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.ts', 'src/test/**', 'src/**/index.ts', 'src/**/*.d.ts'],
      reporter: ['text-summary', 'lcov', 'cobertura'],
      thresholds: { statements: 11, branches: 12, functions: 11, lines: 12 },
    },
  },
});
