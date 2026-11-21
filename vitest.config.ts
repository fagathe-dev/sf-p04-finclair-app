import { defineConfig } from 'vitest/config';
import path from 'path';

// Tests unitaires des moteurs de calcul (assets/ts/calculators/*.test.ts) et des
// contrôleurs DOM (assets/ts/ui/*.test.ts, environnement jsdom).
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'assets/ts'),
      '@calculators': path.resolve(__dirname, 'assets/ts/calculators'),
      '@ui': path.resolve(__dirname, 'assets/ts/ui'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['assets/ts/**/*.test.ts'],
  },
});
