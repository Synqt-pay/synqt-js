// Checks dist/ as built by `npm run build` (run before the tests by pretest).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dist = (file) => path.join(__dirname, '../dist', file);

test('the minified bundle sets the SynqtSDK global in a page and points to its source map', () => {
    const code = readFileSync(dist('synqt.min.js'), 'utf8');
    const page = { document: { currentScript: { src: 'https://cdn.example/synqt.min.js' } }, location: { href: 'https://shop.example/' } };
    page.globalThis = page;
    vm.runInNewContext(code, page);
    assert.equal(typeof page.SynqtSDK.Synqt, 'function');
    assert.equal(typeof page.SynqtSDK.Money, 'function');
    assert.match(code, /\/\/# sourceMappingURL=synqt\.min\.js\.map\s*$/);
    assert.ok(JSON.parse(readFileSync(dist('synqt.min.js.map'), 'utf8')).sources.some((source) => source.endsWith('src/sheet.js')));
});

test('the readable bundle works where module.exports exists, and the fonts sit beside the bundles', () => {
    const sandbox = { module: { exports: {} } };
    vm.runInNewContext(readFileSync(dist('synqt.js'), 'utf8'), sandbox);
    assert.equal(typeof sandbox.module.exports.Synqt, 'function');
    assert.ok(existsSync(dist('fonts/synqt_instrument_sans_regular.ttf')));
});
