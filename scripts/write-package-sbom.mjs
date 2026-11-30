#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// The release workflow stamps the registry name and version before running prepack.
export function packageSbom(pkg) {
    const dependencyFields = ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundledDependencies', 'bundleDependencies'];
    if (dependencyFields.some((field) => Object.keys(pkg[field] || {}).length > 0 || pkg[field] === true)) {
        throw new Error('The package now declares runtime dependencies. Include their resolved versions in the SBOM.');
    }
    const [scope, name] = pkg.name.split('/');
    const registry = pkg.publishConfig?.registry;
    const qualifier = registry && !/^https:\/\/registry\.npmjs\.org\/?$/.test(registry)
        ? `?repository_url=${encodeURIComponent(registry)}` : '';
    const purl = `pkg:npm/${encodeURIComponent(scope)}/${name}@${encodeURIComponent(pkg.version)}${qualifier}`;
    return {
        bomFormat: 'CycloneDX',
        specVersion: '1.6',
        serialNumber: `urn:uuid:${randomUUID()}`,
        version: 1,
        metadata: {
            timestamp: new Date().toISOString(),
            lifecycles: [{ phase: 'build' }],
            component: {
                type: 'library',
                'bom-ref': purl,
                group: scope,
                name,
                version: pkg.version,
                purl,
                licenses: [{ license: { id: pkg.license } }],
                externalReferences: [{ type: 'vcs', url: pkg.repository.url }],
            },
        },
        dependencies: [{ ref: purl, dependsOn: [] }],
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    writeFileSync(new URL('../dist/sbom.cdx.json', import.meta.url), JSON.stringify(packageSbom(pkg), null, 2) + '\n');
}
