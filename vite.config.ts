import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Static SPA, no backend (Architecture §3). Commit SHA stamping is added in T02.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/unit/**/*.spec.ts', 'tests/unit/**/*.spec.tsx'],
    environment: 'node',
    testTimeout: 20_000,
  },
});
