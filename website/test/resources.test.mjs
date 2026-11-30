import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFile(new URL(file, dist), 'utf8');

test('tool pages hydrate their calculators and static resources work without the app bundle', async () => {
    const paths = ['tools/distance', 'tools/radius', 'security', 'benchmarks', 'data/changelog'];
    for (const path of paths) {
        const html = await read(path + '.html');
        assert.equal(html.match(/<h1\b/g)?.length, 1, path);
        assert.ok(html.includes(`rel="canonical" href="https://zipcodes.bluehive.com/${path}"`), path);
        assert.equal(html.includes('<script type="module"'), path.startsWith('tools/'), path);
        if (!path.startsWith('tools/')) assert.ok(!html.includes('rel="modulepreload"'), path);
        assert.equal(html.match(/GTM-TVRXF7L2/g)?.length, 1, path);
        assert.equal(html.match(/zlkldiipr5/g)?.length, 1, path);
        assert.ok(!html.includes('<!--app-html-->'), path);
        assert.ok((await read('sitemap-site.xml')).includes('/' + path + '</loc>'), path);
    }
});

test('the security, benchmark and changelog download links resolve to their published artifacts', async () => {
    const sbom = JSON.parse(await read('security/sbom.cdx.json'));
    assert.equal(sbom.bomFormat, 'CycloneDX');
    assert.equal(sbom.metadata.component.group, '@bluehive');
    assert.equal(sbom.metadata.component.name, 'zipcodes');
    assert.deepEqual(sbom.dependencies[0].dependsOn, []);
    const benchmark = JSON.parse(await read('benchmarks/reference.json'));
    assert.ok(benchmark.results.every((measurement) => measurement.medianNs > 0));
    assert.match(await read('benchmarks/harness.mjs'), /performance/);
    const changelog = await read('data/changelog.html');
    const changes = [...changelog.matchAll(/href="\/(data\/changes\/[^"]+\.tsv)"/g)];
    assert.ok(changes.length >= 2);
    for (const [, path] of changes) assert.match(await read(path), /^change\tzip\t/);
});
