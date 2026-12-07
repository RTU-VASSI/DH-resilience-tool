import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

// VITE_SINGLEFILE=1 saliek visu vienā HTML failā, ko var atvērt bez interneta.
const singleFile = process.env.VITE_SINGLEFILE === '1';

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: singleFile ? [viteSingleFile()] : [],
  build: { outDir: singleFile ? 'dist-offline' : 'dist' },
  test: { include: ['tests/**/*.test.js'] },
});
