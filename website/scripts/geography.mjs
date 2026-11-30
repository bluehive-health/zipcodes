import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@mieweb/ui/components/Button';
import { Input } from '@mieweb/ui/components/Input';
import { directoryShard } from '../public/_worker.js';
import { escapeHtml as escape, writePage } from './page-shell.mjs';
import { latestDatasetRefresh } from './dataset-changelog.mjs';

const number = new Intl.NumberFormat('en-US');
const byName = new Intl.Collator('en-US');
const slug = (name) => name.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const link = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`;
const list = (items) => `<ul class="geo-list">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const zipPath = (record) => '/zip/' + record.zip;
const citiesHeading = (count) => count === 1 ? '1 postal city' : number.format(count) + ' postal cities';
const zipsHeading = (count) => count === 1 ? '1 ZIP code' : number.format(count) + ' ZIP codes';
// BlueHive's provider directory has location pages for the 50 states and DC.
const providerStates = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));

// The visible hierarchy is also the structured breadcrumb Google reads.
function breadcrumbs(parents, current) {
    const trail = [{ path: '/directory', name: 'ZIP code directory' }, ...parents, { name: current }];
    const entries = trail.map(({ path, name }, index) => {
        const nameMarkup = `<span itemprop="name">${escape(name)}</span>`;
        const item = path ? `<a itemprop="item" href="${escape(path)}">${nameMarkup}</a>` : `<span aria-current="page">${nameMarkup}</span>`;
        return `<li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
            ${index ? '<span aria-hidden="true">/</span>' : ''}${item}<meta itemprop="position" content="${index + 1}" /></li>`;
    });
    return `<nav aria-label="Breadcrumb"><ol class="geo-breadcrumbs" itemscope itemtype="https://schema.org/BreadcrumbList">${entries.join('')}</ol></nav>`;
}

function groupRecords(records, states) {
    const groups = new Map();
    for (const record of records) {
        let state = groups.get(record.state);
        if (!state) {
            const name = states.abbr[record.state].toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()).replaceAll(' Of ', ' of ');
            state = { code: record.state, name, slug: slug(name), cities: new Map(), count: 0 };
            state.path = '/state/' + state.slug;
            groups.set(record.state, state);
        }
        if (!state.cities.has(record.city)) state.cities.set(record.city, { name: record.city, records: [] });
        state.cities.get(record.city).records.push(record);
        state.count++;
    }
    for (const state of groups.values()) {
        const seen = new Map();
        for (const city of state.cities.values()) {
            const key = slug(city.name);
            seen.set(key, (seen.get(key) || 0) + 1);
        }
        for (const city of state.cities.values()) {
            const key = slug(city.name);
            // Preserve distinct cities even when accents or punctuation normalize to the same slug.
            const id = key && seen.get(key) === 1 ? key : (key || 'city') + '--' + city.records[0].zip;
            city.path = '/city/' + state.slug + '/' + id;
        }
    }
    return [...groups.values()].sort((a, b) => byName.compare(a.name, b.name));
}

function providerLink(location, state) {
    const url = 'https://bluehive.com/provider/' + (providerStates.has(state.code) ? state.slug + '/' : '');
    return `<p>Looking for occupational health services around ${escape(location)}? Explore ${link(url, 'BlueHive’s provider directory')}.</p>`;
}

function sourceNote(site) {
    return `<p class="geo-source">Locations are compiled from USPS, GeoNames and US Census Bureau data. Coordinates mark approximate ZIP centers. ${link('/#data', 'Data sources')} · Updated ${escape(site.dataUpdated)}.</p>`;
}

function zipPage(record, state, city, nearest, source) {
    const { zip, latitude, longitude } = record;
    const location = city.name + ', ' + state.name;
    const description = `Find the coordinates of ZIP code ${zip} in ${location}, along with nearby ZIP codes and straight-line distances.`;
    const neighbors = nearest(latitude, longitude, 5).filter(({ code }) => code.zip !== zip).slice(0, 4);
    const neighborList = list(neighbors.map(({ code, miles }) => {
        const measurement = miles === 0 ? 'same center' : miles < 0.1 ? 'under 0.1 mi' : miles.toFixed(1) + ' mi';
        return link(zipPath(code), `${code.zip} · ${code.city}, ${code.state}`) + ' <span>· ' + measurement + '</span>';
    }));
    return {
        path: zipPath(record), title: `ZIP code ${zip} in ${location}`, description,
        body: `${breadcrumbs([state, city], zip)}
            <h1>ZIP code ${zip}</h1><p>${link(city.path, city.name)}, ${link(state.path, state.name)} (${escape(record.state)})</p>
            <h2>Coordinates</h2><p>Latitude <strong>${latitude}</strong> · Longitude <strong>${longitude}</strong></p>
            <h2>Nearby ZIP codes</h2><p>Straight-line distances between ZIP centers.</p>${neighborList}
            <p>${link('/tools/radius?zip=' + zip, 'Search within a radius of ' + zip)} · ${link('/tools/distance?from=' + zip, 'Measure distance from ' + zip)}</p>
            ${source}${providerLink(city.name + ', ' + record.state, state)}`,
    };
}

function cityPage(city, state, source) {
    const location = city.name + ', ' + state.name;
    const count = zipsHeading(city.records.length);
    const description = `Browse ${count} in ${location} and find the approximate coordinates of each ZIP center.`;
    return {
        path: city.path, title: `ZIP codes in ${location}`, description, noindex: city.records.length === 1,
        body: `${breadcrumbs([state], city.name)}
            <h1>ZIP codes in ${escape(location)}</h1><p>The dataset lists ${count} for ${escape(city.name)}.</p>
            <h2>ZIP codes and coordinates</h2>${list(city.records.map((record) =>
                link(zipPath(record), record.zip) + ' <span>· ' + record.latitude + ', ' + record.longitude + '</span>'))}
            ${source}${providerLink(city.name + ', ' + state.code, state)}`,
    };
}

function statePage(state) {
    const cities = [...state.cities.values()].sort((a, b) => byName.compare(a.name, b.name));
    const description = `Browse ${zipsHeading(state.count)} across ${citiesHeading(cities.length)} in ${state.name}.`;
    // Break long state directories into letter sections with keyboard-accessible jump links.
    const initials = new Map();
    for (const city of cities) {
        const initial = slug(city.name).charAt(0).toUpperCase() || '#';
        if (!initials.has(initial)) initials.set(initial, []);
        initials.get(initial).push(link(city.path, city.name) + ' <span>· ' + zipsHeading(city.records.length) + '</span>');
    }
    const jumps = [...initials.keys()].map((key) => link('#group-' + slug(key), key)).join(' ');
    return {
        path: state.path, title: `ZIP codes in ${state.name}`, description,
        body: `${breadcrumbs([], state.name)}<h1>ZIP codes in ${escape(state.name)}</h1><p>${escape(description)}</p>
            ${initials.size > 1 ? '<nav aria-label="Jump to cities by first letter" class="geo-letters">' + jumps + '</nav>' : ''}
            ${[...initials].map(([key, items]) => '<section><h2 id="group-' + slug(key) + '">' + escape(key) + '</h2>' + list(items) + '</section>').join('')}
            ${providerLink(state.name, state)}`,
    };
}

function directoryPage(states, count, site) {
    const search = renderToStaticMarkup(createElement('form', { action: '/zip', method: 'get', className: 'geo-search' },
        createElement(Input, { label: 'Find a ZIP code', id: 'directory-zip', name: 'code', type: 'text', inputMode: 'numeric', pattern: '[0-9]{5}', maxLength: 5, required: true, placeholder: 'e.g. 00801' }),
        createElement(Button, { type: 'submit' }, 'Look up')));
    const description = `Find a US ZIP code or browse ${zipsHeading(count)} by state and postal city. Download the complete dataset as JSON.`;
    const datasetDescription = `The dataset contains ${zipsHeading(count)} with postal city, state or territory, latitude and longitude. ZIP codes are five-character strings, including leading zeros.`;
    const download = '/data/zipcodes.json';
    return {
        path: '/directory', title: 'US ZIP code directory', description,
        structuredData: {
            '@context': 'https://schema.org', '@type': 'Dataset', '@id': site.url + '/directory#dataset',
            name: 'US ZIP code database', description: datasetDescription, url: site.url + '/directory',
            creator: { '@type': 'Organization', name: 'BlueHive Health', url: site.bluehive },
            dateModified: latestDatasetRefresh().date, isAccessibleForFree: true,
            distribution: { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: site.url + download },
        },
        body: `<h1>US ZIP code directory</h1><p>${escape(description)}</p>${search}
            <h2 id="regions">States and territories</h2><ul class="region-index">${states.map((state) =>
                `<li><a href="${escape(state.path)}"><strong>${escape(state.name)}</strong><span>${zipsHeading(state.count)}</span></a></li>`).join('')}</ul>
            <h2 id="dataset">US ZIP code database</h2><p>${escape(datasetDescription)}</p>
            <p><a href="${download}" download="zipcodes.json">Download all ZIP codes as JSON</a></p>${sourceNote(site)}`,
    };
}

function writeSitemaps(dist, origin, type, paths) {
    const sitemaps = [];
    // Each sitemap can list at most 50,000 URLs.
    for (let offset = 0; offset < paths.length; offset += 45000) {
        const name = 'sitemap-' + type + '-' + (sitemaps.length + 1) + '.xml';
        const urls = paths.slice(offset, offset + 45000).map((path) => '<url><loc>' + escape(origin + path) + '</loc></url>');
        writeFileSync(new URL(name, dist), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
        sitemaps.push('/' + name);
    }
    return sitemaps;
}

export function buildGeography({ dist, site, page, codes, states, nearest }) {
    const records = Object.values(codes).sort((a, b) => a.zip.localeCompare(b.zip));
    const regions = groupRecords(records, states);
    mkdirSync(new URL('data/', dist), { recursive: true });
    mkdirSync(new URL('directory-data/', dist), { recursive: true });
    writeFileSync(new URL('data/zipcodes.json', dist), JSON.stringify(records) + '\n');

    function writeStatic(definition) {
        writePage(dist, definition.path, page(definition));
    }
    writeStatic(directoryPage(regions, records.length, site));
    writeStatic({ path: '/404', title: 'Page not found', description: 'Find a ZIP code or browse the directory by state.', noindex: true,
        body: '<h1>Page not found</h1><p>Check the address or ' + link('/directory', 'search the ZIP code directory') + '.</p>' });

    // Render one shard at a time. A single output file per page would exceed the Pages asset quota.
    const shards = new Map();
    function add(path, render) {
        const asset = directoryShard(path);
        if (!shards.has(asset)) shards.set(asset, []);
        shards.get(asset).push({ path, render });
    }
    const indexedPlaces = ['/directory'];
    const source = sourceNote(site);
    for (const state of regions) {
        writeStatic(statePage(state));
        indexedPlaces.push(state.path);
        for (const city of state.cities.values()) {
            add(city.path, () => cityPage(city, state, source));
            if (city.records.length > 1) indexedPlaces.push(city.path);
            for (const record of city.records) add(zipPath(record), () => zipPage(record, state, city, nearest, source));
        }
    }
    for (const [asset, entries] of shards) {
        const documents = Object.fromEntries(entries.map(({ path, render }) => [path, page(render())]));
        writeFileSync(new URL(asset.slice(1), dist), gzipSync(JSON.stringify(documents), { level: 3 }));
    }

    console.log(`Generated ${records.length} ZIP pages, ${regions.reduce((count, state) => count + state.cities.size, 0)} city pages and ${regions.length} state pages in ${shards.size} directory shards`);
    return [...writeSitemaps(dist, site.url, 'places', indexedPlaces), ...writeSitemaps(dist, site.url, 'zip', records.map(zipPath))];
}
