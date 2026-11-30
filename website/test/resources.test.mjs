import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFile(new URL(file, dist), 'utf8');

test('prerender the homepage ZIP form, featured profiles and the existing API deep links', async () => {
    const html = await read('index.html');
    const form = html.match(/<form\b[^>]*\brole="search"[^>]*>[\s\S]*?<\/form>/)?.[0];
    assert.ok(form?.includes('action="/zip"') && form.includes('method="get"'));
    assert.match(form, /<input\b[^>]*name="code"/);
    for (const zip of ['10001', '60601', '90012']) assert.ok(html.includes(`href="/zip/${zip}"`));
    const map = await read('images/zip-atlas.svg');
    assert.match(map, /<path\b/);
    const example = html.match(/<div id="api-distance"[\s\S]*?<\/details>/)?.[0];
    assert.ok(example?.includes('1662'), 'publish the distance example at its original fragment');
});

test('publish a real large preview image and page-specific share URLs in prerendered HTML', async () => {
    const image = await readFile(new URL('social/zipcodes.png', dist));
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630]);
    for (const path of ['/', '/directory', '/tools/radius', '/state/arizona']) {
        const html = await read(path === '/' ? 'index.html' : path.slice(1) + '.html');
        assert.ok(html.includes(`property="og:url" content="https://zipcodes.bluehive.com${path}"`), path);
        assert.ok(html.includes('property="og:image" content="https://zipcodes.bluehive.com/social/zipcodes.png"'), path);
        assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), path);
    }
    const directory = await read('directory.html');
    const schemas = [...directory.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
        .map(([, json]) => JSON.parse(json));
    const dataset = schemas.find((schema) => schema['@type'] === 'Dataset');
    assert.equal(dataset.distribution.contentUrl, 'https://zipcodes.bluehive.com/data/zipcodes.json');
    assert.ok(directory.includes(`href="${new URL(dataset.distribution.contentUrl).pathname}"`));
    assert.match(directory, /id="regions">States and territories/);
});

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
