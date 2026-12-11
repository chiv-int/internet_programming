import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({


  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {

      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/testing/**', 'src/prisma/**', 'src/main.ts', '**/*.module.ts', '**/*.spec.ts'],
      reporter: ['text', 'html'],

      thresholds: {
        'src/**/*.service.ts': { lines: 90, branches: 80 },
      },
    },
  },
});
