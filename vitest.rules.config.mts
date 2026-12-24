import { defineConfig } from 'vitest/config';

/** Tests de reglas: se corren dentro de `firebase emulators:exec` (ver npm run test:rules). */
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
