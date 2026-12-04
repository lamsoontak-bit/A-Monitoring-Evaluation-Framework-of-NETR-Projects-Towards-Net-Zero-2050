import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { getBundledSeed } from './src/domain/bundledSeed';

// Commit SHA stamped into the footer (Architecture §15). Vercel and GitHub Actions
// provide it as an env var; locally we ask git; otherwise "local".
function commitSha(): string {
  const fromEnv = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (fromEnv) return fromEnv.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
}

// Fails `vite build` (locally, in CI and on Vercel) if data/*.json is invalid (Architecture §13).
function validateSeed(): Plugin {
  return {
    name: 'netr-validate-seed',
    apply: 'build',
    buildStart() {
      getBundledSeed();
    },
  };
}

// Static SPA, no backend (Architecture §3).
export default defineConfig({
  plugins: [react(), validateSeed()],
  define: {
    __COMMIT_SHA__: JSON.stringify(commitSha()),
  },
  test: {
    include: ['tests/unit/**/*.spec.ts', 'tests/unit/**/*.spec.tsx'],
    environment: 'node',
    testTimeout: 20_000,
  },
});
