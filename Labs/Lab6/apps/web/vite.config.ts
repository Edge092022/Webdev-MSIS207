import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  test: {
    environment: 'node',
    // Unit tests only; Playwright specs in e2e/ run with `npm run test:e2e`.
    include: ['src/**/*.test.ts'],
  },
});
