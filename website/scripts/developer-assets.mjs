import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { packageSbom } from '../../scripts/write-package-sbom.mjs';

export function writeDeveloperAssets({ dist, pkg, version }) {
    const security = new URL('security/', dist);
    const benchmarks = new URL('benchmarks/', dist);
    mkdirSync(security, { recursive: true });
    mkdirSync(benchmarks, { recursive: true });
    const sbom = packageSbom({ ...pkg, name: '@bluehive/zipcodes', version, publishConfig: undefined });
    writeFileSync(new URL('sbom.cdx.json', security), JSON.stringify(sbom, null, 2) + '\n');
    const report = new URL('../src/benchmark-snapshot.json', import.meta.url);
    const harness = new URL('../../scripts/bench.mjs', import.meta.url);
    const { harnessSha256 } = JSON.parse(readFileSync(report, 'utf8'));
    if (createHash('sha256').update(readFileSync(harness)).digest('hex') !== harnessSha256) {
        throw new Error('Refresh the reference benchmark after changing scripts/bench.mjs (see README).');
    }
    copyFileSync(report, new URL('reference.json', benchmarks));
    copyFileSync(harness, new URL('harness.mjs', benchmarks));
}
