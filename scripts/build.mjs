// Builds dist/: synqt.js (readable), synqt.min.js with its source map, and the fonts the script loads from beside itself.
// The bundle includes @synqt/core, so one script tag is enough in a page.
import {build} from 'esbuild';
import {cpSync, rmSync} from 'node:fs';

rmSync('dist', {recursive: true, force: true});

const options = {
    entryPoints: ['src/index.js'],
    bundle: true,
    format: 'iife',
    globalName: 'SynqtSDK', // the browser global; the exports become its properties
    footer: {js: "if (typeof module === 'object' && module.exports) module.exports = SynqtSDK;"}, // Node can require it
    legalComments: 'inline',
    logLevel: 'warning',
};
await build({...options, outfile: 'dist/synqt.js'});
await build({...options, outfile: 'dist/synqt.min.js', minify: true, sourcemap: true});
cpSync('fonts', 'dist/fonts', {recursive: true});
