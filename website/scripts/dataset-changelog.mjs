import { readFileSync } from 'node:fs';
import { escapeHtml as esc } from './page-shell.mjs';

const history = JSON.parse(readFileSync(new URL('../../data/refresh-history.json', import.meta.url), 'utf8'));
const number = (value) => value.toLocaleString('en-US');
const month = (release) => new Date(release + '-02T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function latestDatasetRefresh() {
    const { date, uspsRelease, count, regions } = history[0];
    return { date, uspsRelease, count, regions };
}

function example({ type, zip, previous, current }) {
    const place = (row) => esc(row.city) + ', ' + esc(row.state);
    if (type === 'added') return `<li><strong>${zip}</strong> added for ${place(current)}.</li>`;
    if (type === 'removed') return `<li><strong>${zip}</strong> removed from the dataset (previously ${place(previous)}).</li>`;
    const changes = Object.keys(current).filter((key) => current[key] !== previous[key])
        .map((key) => `${key} changed from ${esc(previous[key])} to ${esc(current[key])}`);
    return `<li><strong>${zip}</strong> (${place(current)}) &mdash; ${changes.join(', ')}.</li>`;
}

function edition(entry) {
    const { id, date, label, uspsRelease, previousCount, count, counts, examples, source } = entry;
    const day = new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const sourceLabel = source.startsWith('https://github.com/') ? 'Compare releases on GitHub' : 'USPS source workbook';
    return `<section aria-labelledby="entry-${esc(id)}">
        <h2 id="entry-${esc(id)}">${esc(label)}</h2>
        <p><time datetime="${esc(date)}">${day}</time> · USPS ${month(uspsRelease)}</p>
        <p><strong>${number(counts.added)} added · ${number(counts.removed)} removed · ${number(counts.modified)} modified</strong></p>
        <p>The dataset contains ${number(count)} ZIP codes in this edition and ${number(previousCount)} in the previous one.</p>
        ${examples.length ? '<h3>Examples</h3><ul>' + examples.map(example).join('') + '</ul>' : ''}
        <p><a href="/data/changes/${encodeURIComponent(id)}.tsv" download>Download this change list (TSV)</a> · <a href="${esc(source)}">${sourceLabel}</a></p>
    </section>`;
}

export function datasetChangelogPage() {
    const title = 'ZIP code dataset changelog';
    const description = 'See which ZIP codes were added, removed, or updated, and download the full record-by-record changes for each edition.';
    return {
        path: '/data/changelog', title, description,
        body: `<h1>${title}</h1><p>${description}</p>
        <p>Each comparison matches five-digit ZIP codes across two snapshots. A modification is a change to the city, state, latitude, or longitude. A removal means the code left this dataset.</p>
        ${history.map(edition).join('')}
        <h2>How the data is refreshed</h2>
        <p>The monthly refresh checks the <a href="https://postalpro.usps.com/ZIP_Locale_Detail">USPS ZIP Locale Detail workbook</a> and <a href="https://download.geonames.org/export/zip/">GeoNames postal data</a>. The <a href="https://geocoding.geo.census.gov/geocoder/">US Census Bureau geocoder</a> supplies coordinates for matched post offices when other sources lack them. Maintainers review proposed changes before release.</p>`,
    };
}
