import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: { JWT_SECRET: 'test-key-123456789012345678901234567890' },
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
