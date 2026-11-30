// Compare complete snapshots by ZIP; row order and numeric formatting carry no meaning.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fields = ['city', 'state', 'latitude', 'longitude'];
const header = 'zip\tlatitude\tlongitude\tcity\tstate';

export function readSnapshot(tsv) {
    const [first, ...lines] = tsv.trimEnd().split(/\r?\n/);
    if (first !== header || !lines.length) throw new Error('Expected a nonempty ZIP code dataset');
    const result = new Map();
    for (const line of lines) {
        const [zip, lat, lon, city, state, ...extra] = line.split('\t');
        const latitude = Number(lat);
        const longitude = Number(lon);
        const validCoordinates = lat && lon && Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
            Number.isFinite(longitude) && Math.abs(longitude) <= 180;
        const validPlace = city && !/[\x00-\x1f|;]/.test(city) && /^[A-Z]{2}$/.test(state);
        if (!/^\d{5}$/.test(zip) || result.has(zip) || !validCoordinates || !validPlace || extra.length) {
            throw new Error(`Invalid or duplicate ZIP record: ${JSON.stringify(line)}`);
        }
        result.set(zip, { city, state, latitude, longitude });
    }
    return result;
}

export function compareSnapshots(before, after) {
    const changes = [];
    for (const zip of [...new Set([...before.keys(), ...after.keys()])].sort()) {
        const previous = before.get(zip);
        const current = after.get(zip);
        if (!previous) changes.push({ type: 'added', zip, current });
        else if (!current) changes.push({ type: 'removed', zip, previous });
        else if (fields.some((field) => previous[field] !== current[field])) {
            changes.push({ type: 'modified', zip, previous, current });
        }
    }
    return changes;
}

export function describeRefresh(before, after, { id, date, label, uspsRelease, source }) {
    const changes = compareSnapshots(before, after);
    const counts = { added: 0, removed: 0, modified: 0 };
    const examples = [];
    for (const change of changes) {
        counts[change.type]++;
        if (counts[change.type] <= 2) examples.push(change);
    }
    const values = (record) => fields.map((field) => record?.[field] ?? '\\N');
    const rows = changes.map(({ type, zip, previous, current }) =>
        [type, zip, ...values(previous), ...values(current)].join('\t'));
    const columns = ['change', 'zip', ...fields.map((f) => 'before_' + f), ...fields.map((f) => 'after_' + f)];
    const diff = [columns.join('\t'), ...rows].join('\n') + '\n';
    const entry = {
        id, date, label, uspsRelease, source, previousCount: before.size, count: after.size,
        regions: new Set([...after.values()].map((row) => row.state)).size, counts, examples,
    };
    return { diff, entry };
}

function replaceFile(path, text) {
    const temporary = path + '.tmp-' + process.pid;
    writeFileSync(temporary, text);
    renameSync(temporary, path);
}

function record(candidatePath, release, workbookUrl) {
    if (!candidatePath || !/^\d{4}-(0[1-9]|1[0-2])$/.test(release)) {
        throw new Error('Usage: node scripts/record-data-refresh.mjs candidate.tsv YYYY-MM workbook-url');
    }
    const source = new URL(workbookUrl);
    if (source.origin !== 'https://postalpro.usps.com' ||
        !new RegExp('^/mnt/glusterfs/' + release + '/zip_locale_detail\\.xlsx?$', 'i').test(source.pathname)) {
        throw new Error('Expected a USPS workbook for the selected release');
    }
    const dataPath = join(root, 'data/zipcodes.tsv');
    const historyPath = join(root, 'data/refresh-history.json');
    const history = JSON.parse(readFileSync(historyPath, 'utf8'));
    const candidate = readFileSync(candidatePath, 'utf8');
    const current = readFileSync(dataPath, 'utf8');
    const before = readSnapshot(current);
    const after = readSnapshot(candidate);
    const date = new Date().toISOString().slice(0, 10);
    const snapshotHash = createHash('sha256').update(candidate).digest('hex');
    if (release < history[0].uspsRelease) throw new Error('Refusing to replace the dataset with an older USPS release');
    if (history[0].uspsRelease === release && history[0].snapshotHash === snapshotHash) {
        // Finish installing the dataset if a previous process stopped after recording its metadata.
        if (current !== candidate) replaceFile(dataPath, candidate);
        return;
    }
    // A later refresh can restore an earlier snapshot. Identify the transition so old downloads stay immutable.
    const transition = createHash('sha256').update(history[0].id + ':' + snapshotHash).digest('hex').slice(0, 12);
    const id = `${release}-${transition}`;
    const { diff, entry } = describeRefresh(before, after, { id, date, label: 'Dataset refresh', uspsRelease: release, source: source.href });
    const { added, removed, modified } = entry.counts;
    if (!added && !removed && !modified && release === history[0].uspsRelease) {
        console.log('No record or USPS release changes.');
        return;
    }
    const directory = join(root, 'website/public/data/changes');
    mkdirSync(directory, { recursive: true });
    replaceFile(join(directory, id + '.tsv'), diff);
    replaceFile(historyPath, JSON.stringify([{ ...entry, snapshotHash }, ...history], null, 2) + '\n');
    replaceFile(dataPath, candidate);
    console.log(`Recorded ${added} additions, ${removed} removals and ${modified} modifications; ${entry.count} total ZIP codes.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) record(...process.argv.slice(2));
