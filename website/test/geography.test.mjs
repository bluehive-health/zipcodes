import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import worker from '../public/_worker.js';

const dist = new URL('../dist/', import.meta.url);
const origin = 'https://zipcodes.bluehive.com';
const assets = {
    async fetch(input) {
        const path = new URL(input.url || input).pathname;
        try {
            return new Response(await readFile(new URL('.' + (path === '/404' ? '/404.html' : path), dist)));
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
            return new Response(null, { status: 404 });
        }
    },
};
const visit = (path, method = 'GET') => worker.fetch(new Request(origin + path, { method }), { ASSETS: assets });

test('serve prerendered ZIP, state and city pages with working cross-links', async () => {
    const zip = await visit('/zip/85001');
    assert.equal(zip.status, 200);
    const html = await zip.text();
    assert.match(html, /<h1>ZIP code 85001<\/h1>/);
    assert.match(html, /rel="canonical" href="https:\/\/zipcodes\.bluehive\.com\/zip\/85001"/);
    assert.match(html, /href="\/city\/arizona\/phoenix"/);
    assert.match(html, /href="\/tools\/radius\?zip=85001"/);
    assert.match(html, /Nearby ZIP codes/);
    const trail = html.match(/<nav aria-label="Breadcrumb">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(trail?.includes('itemtype="https://schema.org/BreadcrumbList"'));
    assert.deepEqual([...trail.matchAll(/itemprop="name">([^<]+)</g)].map(([, name]) => name), ['ZIP code directory', 'Arizona', 'Phoenix', '85001']);
    assert.deepEqual([...trail.matchAll(/itemprop="position" content="(\d+)"/g)].map(([, position]) => position), ['1', '2', '3', '4']);

    const city = await (await visit('/city/arizona/phoenix')).text();
    assert.match(city, /href="\/zip\/85001"/);
    assert.match(city, /href="\/state\/arizona"/);
    const state = await readFile(new URL('state/arizona.html', dist), 'utf8');
    assert.match(state, /href="\/city\/arizona\/phoenix"/);
});

test('preserve leading zeros and distinguish missing locations from successful pages', async () => {
    const result = await visit('/zip?code=00801');
    assert.equal(result.headers.get('location'), origin + '/zip/00801');
    assert.match(await (await visit('/zip/00801')).text(), /<h1>ZIP code 00801<\/h1>/);
    assert.equal((await visit('/zip/00801/')).status, 308);
    assert.equal(await (await visit('/zip/00801', 'HEAD')).text(), '');
    assert.equal((await visit('/zip/00801', 'POST')).status, 405);
    for (const path of ['/zip/00000', '/zip/invalid', '/city/arizona/no-such-city']) {
        const missing = await visit(path);
        assert.equal(missing.status, 404);
        assert.match(await missing.text(), /Page not found/);
    }
});

test('download and sitemaps agree on ZIP coverage and city indexing', async () => {
    const records = JSON.parse(await readFile(new URL('data/zipcodes.json', dist), 'utf8'));
    const mapIndex = await readFile(new URL('sitemap.xml', dist), 'utf8');
    const indexed = new Set();
    for (const [, map] of mapIndex.matchAll(/<loc>[^<]+\/(sitemap-(?:zip|places)-\d+\.xml)<\/loc>/g)) {
        const sitemap = await readFile(new URL(map, dist), 'utf8');
        for (const [, href] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) indexed.add(new URL(href).pathname);
    }
    assert.deepEqual([...indexed].filter((path) => path.startsWith('/zip/')).sort(), records.map(({ zip }) => '/zip/' + zip).sort());
    for (const [city, path] of [['Ajo', '/city/arizona/ajo'], ['Phoenix', '/city/arizona/phoenix']]) {
        const count = records.filter((record) => record.city === city && record.state === 'AZ').length;
        assert.ok(count > 0);
        assert.equal(indexed.has(path), count > 1);
        assert.equal((await (await visit(path)).text()).includes('noindex,follow'), count === 1);
    }
});
