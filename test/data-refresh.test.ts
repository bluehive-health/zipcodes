import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { compareSnapshots, readSnapshot } from '../scripts/record-data-refresh.mjs';

const header = 'zip\tlatitude\tlongitude\tcity\tstate';
const readRows = (...rows: string[]) => readSnapshot([header, ...rows].join('\n'));

it('compares records by ZIP across row reordering, formatting and real changes', () => {
    const before = readRows('00801\t18\t-65\tOld City\tVI', '00601\t18\t-66\tAdjuntas\tPR', '96910\t13\t144\tHagatna\tGU');
    const after = readRows('96910\t13.0000\t144\tHagatna\tGU', '00801\t18\t-65\tNew City\tVI', '00602\t18\t-66\tAguada\tPR');
    expect(compareSnapshots(before, after).map(({ type, zip }) => [type, zip])).toEqual([
        ['removed', '00601'], ['added', '00602'], ['modified', '00801'],
    ]);
    expect(() => readRows('00602\t\t-66\tAguada\tPR')).toThrow();
    expect(() => readRows('00602\t18\t-66\tAguada\tPR', '00602\t18\t-66\tAguada\tPR')).toThrow();
});

it('keeps the public changelog and downloadable comparisons in sync with the shipped dataset', () => {
    const history = JSON.parse(readFileSync(new URL('../data/refresh-history.json', import.meta.url), 'utf8'));
    const records = readSnapshot(readFileSync(new URL('../data/zipcodes.tsv', import.meta.url), 'utf8'));
    expect(history[0].count).toBe(records.size);
    expect(history[0].regions).toBe(new Set([...records.values()].map((row) => row.state)).size);
    for (const entry of history) {
        const rows = readFileSync(new URL(`../website/public/data/changes/${entry.id}.tsv`, import.meta.url), 'utf8').trimEnd().split('\n').slice(1);
        for (const type of ['added', 'removed', 'modified']) {
            expect(rows.filter((row) => row.split('\t')[0] === type)).toHaveLength(entry.counts[type]);
        }
        expect(entry.previousCount + entry.counts.added - entry.counts.removed).toBe(entry.count);
    }
});
