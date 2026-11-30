#!/usr/bin/env node
// npm run bench builds the library first. Use --json on this script for a portable report.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, release } from 'node:os';
import { performance } from 'node:perf_hooks';

const require = createRequire(import.meta.url);
const samples = 5;
const loadStart = performance.now();
const zipcodes = require('../dist/index.js');
const loadMs = performance.now() - loadStart;

function measure(call, iterations, consume) {
    // Each callback consumes its result. Include the same loop overhead in every batch.
    const runBatch = () => {
        let checksum = 0;
        for (let i = 0; i < iterations; i++) checksum += consume();
        if (!Number.isFinite(checksum)) throw new Error(`Unexpected result from ${call}`);
    };
    runBatch(); // Warm the JIT and construct any lazy index before taking samples.
    const nanosecondsPerCall = [];
    for (let sample = 0; sample < samples; sample++) {
        const start = performance.now();
        runBatch();
        nanosecondsPerCall.push((performance.now() - start) * 1e6 / iterations);
    }
    const sorted = [...nanosecondsPerCall].sort((a, b) => a - b);
    return { call, iterations, medianNs: sorted[Math.floor(samples / 2)], samplesNs: nanosecondsPerCall };
}

const results = [
    measure("lookup('90210')", 1e6, () => zipcodes.lookup('90210').zip.length),
    measure('distance(62959, 90210)', 1e6, () => zipcodes.distance(62959, 90210)),
    measure("lookupByName('New York', 'NY')", 1e5, () => zipcodes.lookupByName('New York', 'NY').length),
    measure("lookupByState('CA')", 1e4, () => zipcodes.lookupByState('CA').length),
    measure("search('san')", 1e5, () => zipcodes.search('san').length),
    measure('radius(95014, 50)', 2e3, () => zipcodes.radius(95014, 50).length),
    measure('lookupByCoords(40.715, -73.985)', 5e2, () => zipcodes.lookupByCoords(40.715, -73.985).zip.length),
    measure('nearest(40.715, -73.985, 10)', 5e2, () => zipcodes.nearest(40.715, -73.985, 10).length),
];

function sha256(path) {
    return createHash('sha256').update(readFileSync(new URL(path, import.meta.url))).digest('hex');
}

const report = {
    measuredAt: new Date().toISOString(),
    sourceCommit: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: new URL('../', import.meta.url), encoding: 'utf8' }).stdout?.trim() || null,
    packageVersion: require('../package.json').version,
    zipCount: Object.keys(zipcodes.codes).length,
    node: process.version,
    platform: process.platform,
    osRelease: release(),
    arch: process.arch,
    cpu: cpus()[0]?.model || 'unknown',
    datasetSha256: sha256('../data/zipcodes.tsv'),
    librarySha256: sha256('../dist/index.js'),
    harnessSha256: sha256('./bench.mjs'),
    loadMs,
    results,
};

if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
} else {
    console.log(`Node ${report.node}, ${report.platform}/${report.arch}, ${report.cpu}, ${report.zipCount} ZIPs`);
    console.log(`require() in a fresh process: ${loadMs.toFixed(1)} ms`);
    console.log(`Warm median of ${samples} batches (nanoseconds per call):`);
    for (const row of results) console.log(`${row.call.padEnd(34)} ${row.medianNs.toFixed(1).padStart(12)} ns`);
}
