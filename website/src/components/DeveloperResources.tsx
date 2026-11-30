import { useEffect, useState } from 'react';
import { Badge } from '@mieweb/ui/components/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@mieweb/ui/components/Table';
import { formatTiming } from '../benchmark';
import snapshot from '../benchmark-snapshot.json';
import { developerContent as copy } from '../developer-content';
import { site } from '../content';
import { Section } from './Section';

const link = 'resource-link';
const number = new Intl.NumberFormat('en-US');
const repoApi = 'https://api.github.com/repos/bluehive-health/zipcodes';
const badges = [
    {
        label: copy.activity.downloads, href: site.npm,
        api: 'https://api.npmjs.org/downloads/point/last-month/@bluehive/zipcodes',
        value: (data: Record<string, unknown>) => data.package === site.name ? count(data.downloads) : undefined,
    },
    { label: copy.activity.stars, href: site.github + '/stargazers', api: repoApi, value: (data: Record<string, unknown>) => count(data.stargazers_count) },
    {
        label: copy.activity.release, href: site.github + '/releases/latest', api: repoApi + '/releases/latest',
        value: (data: Record<string, unknown>) => typeof data.tag_name === 'string' ? data.tag_name : undefined,
    },
];

function count(value: unknown) {
    if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return number.format(value);
}

function ProjectActivity() {
    const [metrics, setMetrics] = useState<Record<string, string>>({});
    useEffect(() => {
        const controller = new AbortController();
        for (const badge of badges) {
            fetch(badge.api, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
                .then(async (response) => {
                    if (!response.ok) return;
                    const value = badge.value(await response.json());
                    if (value && !controller.signal.aborted) setMetrics((current) => ({ ...current, [badge.api]: value }));
                })
                .catch(() => { /* Each badge remains a usable source link when its API is unavailable. */ });
        }
        return () => controller.abort();
    }, []);

    return (
        <div className="flex flex-wrap gap-3" role="group" aria-label={copy.activity.title}>
            {badges.map((badge) => (
                <a href={badge.href} key={badge.api}>
                    <Badge variant="outline">{badge.label}{metrics[badge.api] && ` · ${metrics[badge.api]}`}</Badge>
                </a>
            ))}
        </div>
    );
}

export function DeveloperResources() {
    const migration = copy.migration;
    return (
        <Section id="developers" title="Developer resources">
            <ProjectActivity />
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                <a className={link} href="/benchmarks">Benchmark results</a>
                <a className={link} href="/security">Package security and SBOM</a>
            </p>
            <h3 id="migration" className="mt-10 text-2xl font-bold">{migration.title}</h3>
            <p className="text-muted-foreground my-4 max-w-3xl">{migration.intro}</p>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-labelledby="migration">
                <Table responsive={false} aria-label="ZIP code package comparison">
                    <TableHeader><TableRow><TableHead>Feature</TableHead><TableHead>{migration.original}</TableHead><TableHead>{migration.fork}</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {migration.rows.map(([feature, original, fork]) => (
                            <TableRow key={feature}><TableHead scope="row">{feature}</TableHead><TableCell>{original}</TableCell><TableCell>{fork}</TableCell></TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <p className="mt-4"><a className={link} href={migration.originalUrl}>Original package source</a></p>
        </Section>
    );
}

export function SecurityPage() {
    const security = copy.security;
    return (
        <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <h1 className="text-4xl font-extrabold tracking-tight">{security.title}</h1>
            <p className="text-muted-foreground mt-3 text-lg">{security.intro}</p>
            <dl className="border-border my-8 divide-y divide-border border-y">
                {security.runtime.map(([title, detail]) => (
                    <div key={title} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr]"><dt className="font-bold">{title}</dt><dd>{detail}</dd></div>
                ))}
            </dl>
            <h2 className="text-2xl font-bold">Software bill of materials</h2>
            <p className="my-3">{security.sbom}</p>
            <a className={link} href="/security/sbom.cdx.json" download>Download the CycloneDX SBOM (JSON)</a>
            <h2 className="mt-8 text-2xl font-bold">Installing the package</h2>
            <p className="my-3">{security.registry}</p>
            <a className={link} href={site.npm}>View the package on npm</a>
            <h2 className="mt-8 text-2xl font-bold">Website analytics</h2>
            <p className="mt-3">{security.website}</p>
        </article>
    );
}

export function BenchmarksPage() {
    const benchmarks = copy.benchmarks;
    return (
        <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <h1 className="text-4xl font-extrabold tracking-tight">{benchmarks.title}</h1>
            <p className="text-muted-foreground mt-3 text-lg">{benchmarks.intro}</p>
            <h2 className="mt-8 text-2xl font-bold">Reference run</h2>
            <p className="mt-2">{snapshot.cpu} · {snapshot.platform}/{snapshot.arch} · Node.js {snapshot.node} · {site.name} {snapshot.packageVersion} · {number.format(snapshot.zipCount)} ZIP codes</p>
            <p className="my-4">{benchmarks.method}</p>
            <Table aria-label="Median warm benchmark timings">
                <TableHeader><TableRow><TableHead>Operation</TableHead><TableHead numeric>Calls per batch</TableHead><TableHead numeric>Time per call</TableHead></TableRow></TableHeader>
                <TableBody>
                    {snapshot.results.map((row) => (
                        <TableRow key={row.call}>
                            <TableHead scope="row"><code>{row.call}</code></TableHead>
                            <TableCell numeric>{number.format(row.iterations)}</TableCell>
                            <TableCell numeric>{formatTiming(row.medianNs)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <p className="mt-3">A fresh process loaded the CommonJS package in {snapshot.loadMs.toFixed(1)} ms on this run.</p>
            <h2 className="mt-8 text-2xl font-bold">Reproduce the run</h2>
            <p className="my-3">{benchmarks.reproduce}</p>
            <pre className="bg-muted overflow-x-auto rounded-lg p-4 text-sm"><code>{benchmarks.command}</code></pre>
            <p className="mt-4"><a className={link} href="/benchmarks/reference.json" download>Download the benchmark report (JSON)</a></p>
        </article>
    );
}
