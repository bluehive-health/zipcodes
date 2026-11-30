import snapshot from './benchmark-snapshot.json';

export const developerContent = {
    activity: {
        title: 'Project activity',
        downloads: 'npm downloads · 30 days',
        stars: 'GitHub stars',
        release: 'Latest GitHub release',
    },
    migration: {
        title: 'Moving from zipcodes',
        intro: 'For US lookups, change the package name in your imports. Check the coverage and input differences below before migrating an application.',
        original: 'zipcodes 8.0.0',
        fork: '@bluehive/zipcodes 9.x',
        originalUrl: 'https://github.com/davglass/zipcodes/tree/9e0b94dfba9b2ca2f77f103904e82f7bdc6665bc',
        rows: [
            ['Coverage', 'US ZIP codes and Canadian postal prefixes', 'US ZIP codes and territories'],
            ['Lookup inputs', 'US five-digit ZIPs and the first three characters of Canadian codes', 'Five-digit ZIPs, ZIP+4 and zero-padded numeric ZIPs'],
            ['JavaScript and types', 'CommonJS, with type declarations available separately', 'CommonJS, native ES modules and bundled TypeScript declarations'],
            ['Geographic queries', 'City, state, distance, radius and closest ZIP', 'Also supports city-prefix search, validation and nearest ZIPs with distances'],
        ],
    },
    security: {
        title: 'Package security',
        intro: 'The npm library runs ZIP code lookups inside your application using the dataset included in the package.',
        runtime: [
            ['Network access', 'All lookup, distance and search functions run locally. They make no network requests or telemetry calls.'],
            ['Credentials', 'The library needs no API key, access token or service account at runtime.'],
            ['Runtime dependencies', 'The distribution includes the compiled library, type declarations and ZIP code data. It has zero runtime package dependencies.'],
        ],
        sbom: 'The CycloneDX 1.6 inventory identifies the public npm package, version, license and runtime dependency graph for this site build. Releases built with the SBOM generator also ship a registry-specific inventory at dist/sbom.cdx.json.',
        website: 'This documentation site loads assets, Google Tag Manager and Microsoft Clarity. The project activity badges request public statistics from npm and GitHub. Applications that install the library bring in none of the website scripts.',
        registry: 'The public npm package is @bluehive/zipcodes. The GitHub Packages mirror uses @bluehive-health/zipcodes and requires a GitHub token to install.',
    },
    benchmarks: {
        title: 'ZIP code lookup benchmarks',
        intro: 'These timings come from a single reference machine. Use the same inputs on your deployment hardware to estimate your own latency.',
        method: 'Each operation gets one untimed warm-up batch, including construction of any search index. The table reports the median time per call across five timed batches in one Node.js process. Timings include the loop and reading the return value.',
        reproduce: 'From a fresh clone of the repository, use the measured source revision and download the matching benchmark script. Run on an idle machine using the Node.js version above. The JSON report includes all five samples and SHA-256 hashes of the script, dataset and compiled entry point.',
        command: [
            `git checkout ${snapshot.sourceCommit}`,
            'curl -fsSLo scripts/bench.mjs https://zipcodes.bluehive.com/benchmarks/harness.mjs',
            `echo "${snapshot.harnessSha256}  scripts/bench.mjs" | shasum -a 256 -c -`,
            'npm install',
            'npm run build',
            'node scripts/bench.mjs --json',
        ].join('\n'),
    },
} as const;
