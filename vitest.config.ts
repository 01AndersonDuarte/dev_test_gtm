import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by nest g library.
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'test/**'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
    root: './',
    include: ['test/**/*.spec.ts'],
  },
});
