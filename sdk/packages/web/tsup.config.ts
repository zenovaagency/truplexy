import { readFile } from 'node:fs/promises';
import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    target: 'es2020',
  },
  {
    // The CDN build: <script src="…/truplexy.min.js" defer></script>
    entry: { truplexy: 'src/auto.ts' },
    format: ['iife'],
    outExtension: () => ({ js: '.min.js' }),
    target: 'es2018',
    minify: true,
    // The stylesheet and the markup are strings, which the minifier leaves alone, so their spacing is taken out here.
    esbuildPlugins: [
      {
        name: 'squeeze-strings',
        setup(build) {
          build.onLoad({ filter: /element\.ts$/ }, async ({ path }) => ({ loader: 'ts', contents: (await readFile(path, 'utf8')).replace(/>\r?\n\s+</g, '><') }))
          build.onLoad({ filter: /styles\.ts$/ }, async ({ path }) => ({
            loader: 'ts',
            contents: (await readFile(path, 'utf8')).replace(/\r?\n\s*/g, '\n').replace(/([:;,{}]) +/g, '$1').replace(/ +([{}])/g, '$1').replace(/;\n?}/g, '}'),
          }));
        },
      },
    ],
  },
]);
