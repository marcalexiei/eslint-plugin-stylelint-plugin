import { defineConfig } from 'tsdown';

// `target` is left unset: tsdown derives it from `engines.node`.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  // `typescript` is TypeScript 6 here, which typescript-eslint needs
  dts: { generator: 'tsgo', tsgo: { moduleUrl: import.meta.resolve('@typescript/native') } },
  clean: true,
  outDir: 'dist',
  unbundle: true,
});
