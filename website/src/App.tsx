import { Badge } from '@mieweb/ui/components/Badge';
import { Button, buttonVariants } from '@mieweb/ui/components/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@mieweb/ui/components/Card';
import { Input } from '@mieweb/ui/components/Input';
import { CopyButton } from '@mieweb/ui/components/CopyButton';
import { CodeBlock } from '@mieweb/ui/components/Markdown';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mieweb/ui/components/Tabs';
import { ThemeProvider, ThemeToggle } from '@mieweb/ui/components/ThemeProvider';
import { ArrowRight, ArrowUpRight, BookOpen, Compass, Github, Map, Menu, Plus, Radius, Route, Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ZipAtlas } from './components/ZipAtlas';
import { Playground } from './components/Playground';
import { Section } from './components/Section';
import { DeveloperResources } from './components/DeveloperResources';
import { api, dataSources, explore, faq, features, highlights, nav, quickStart, site, zipCodeType } from './content';

function Header() {
    const menu = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        const closeOutside = (event: PointerEvent) => {
            if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target)) menu.current.open = false;
        };
        document.addEventListener('pointerdown', closeOutside);
        return () => document.removeEventListener('pointerdown', closeOutside);
    }, []);
    return (
        <header className="landing-header">
            <div className="landing-width landing-header-inner">
                <a href="/" className="site-wordmark" aria-label="zipcodes home by BlueHive">
                    <img src="/favicon.svg" width="32" height="32" alt="" />zipcodes
                </a>
                <span className="brand-credit">by <b>BlueHive</b></span>
                <nav className="desktop-nav" aria-label="Main navigation">
                    {nav.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
                </nav>
                <div className="header-actions">
                    <a className="github-link" href={site.github} aria-label="BlueHive ZIP Codes on GitHub">
                        <Github size={17} aria-hidden="true" /><span>GitHub</span>
                    </a>
                    <ThemeToggle variant="ghost" size="sm" />
                    <details className="mobile-nav" ref={menu} onKeyDown={(event) => {
                        if (event.key === 'Escape' && menu.current?.open) {
                            menu.current.open = false;
                            menu.current.querySelector('summary')?.focus();
                        }
                    }}>
                        <summary aria-label="Site menu"><Menu size={21} aria-hidden="true" /></summary>
                        <nav aria-label="Main navigation">
                            {nav.map(({ href, label }) => <a key={href} href={href} onClick={() => {
                                if (menu.current) menu.current.open = false;
                            }}>{label}</a>)}
                        </nav>
                    </details>
                </div>
            </div>
        </header>
    );
}

function InstallCommand() {
    return (
        <div className="border-border bg-card flex w-full max-w-md items-center gap-3 rounded-xl border py-2 ps-4 pe-2 shadow-sm">
            <span className="text-muted-foreground font-mono select-none" aria-hidden="true">
                $
            </span>
            <code className="text-foreground flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap">{site.install}</code>
            <CopyButton value={site.install} label="Copy install command" copiedLabel="Copied" />
        </div>
    );
}

function Hero() {
    return (
        <section id="top" className="landing-hero" aria-labelledby="atlas-title">
            <div className="landing-width hero-grid">
                <div className="hero-intro">
                    <a className="edition-link" href="/data/changelog"><span aria-hidden="true" />Updated {site.dataUpdated}</a>
                    <h1 id="atlas-title">The US ZIP <br />code <em>atlas.</em></h1>
                    <p className="hero-lede">{site.lede}</p>
                    <form className="hero-search" role="search" aria-label="ZIP code lookup" action="/zip" method="get">
                        <Search size={20} aria-hidden="true" />
                        <Input name="code" label="Five-digit US ZIP code" hideLabel required inputMode="numeric"
                            autoComplete="postal-code" pattern="[0-9]{5}" maxLength={5} placeholder="Enter a ZIP code" />
                        <Button type="submit" rightIcon={<ArrowRight size={17} aria-hidden="true" />}>Look up</Button>
                    </form>
                    <div className="hero-links">
                        <a href="/directory">Browse by state <ArrowUpRight size={14} aria-hidden="true" /></a>
                        <a href="#quick-start"><BookOpen size={15} aria-hidden="true" /> Developer quick start</a>
                    </div>
                </div>
                <ZipAtlas />
            </div>
            <dl className="landing-width hero-stats">
                {highlights.map((item) => <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd><a href={item.href} aria-label={`${item.value} ${item.label}`}>{item.value}</a></dd>
                </div>)}
            </dl>
        </section>
    );
}

const toolIcons = [Map, Route, Radius] as const;

function Explore() {
    return (
        <section id="tools" className="landing-width explore-tools" aria-labelledby="tools-title">
            <h2 id="tools-title"><Compass size={23} aria-hidden="true" /> Explore the tools</h2>
            <div className="tool-grid">
                {explore.map((item, index) => {
                    const Icon = toolIcons[index]!;
                    return <a className="tool-link" href={item.href} key={item.href}>
                        <span className="tool-icon"><Icon size={23} aria-hidden="true" /></span>
                        <span className="tool-description"><strong>{item.title}</strong><span>{item.description}</span></span>
                        <ArrowUpRight className="tool-arrow" size={17} aria-hidden="true" />
                    </a>;
                })}
            </div>
        </section>
    );
}

function QuickStart() {
    return (
        <Section
            id="quick-start"
            title="Quick start"
            intro="Install the package, import a function, call it. Everything is synchronous."
        >
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <div className="min-w-0 space-y-4">
                    <h3 className="text-foreground text-lg font-bold">1. Install</h3>
                    <InstallCommand />
                    <p className="text-muted-foreground text-sm">
                        Also works with <code className="font-mono">pnpm add</code>, <code className="font-mono">yarn add</code>{' '}
                        and <code className="font-mono">bun add</code>. Requires Node.js 18 or newer.
                    </p>
                    <h3 className="text-foreground pt-2 text-lg font-bold">The record you get back</h3>
                    <CodeBlock code={zipCodeType} language="typescript" />
                </div>
                <div className="min-w-0 space-y-4">
                    <h3 className="text-foreground text-lg font-bold">2. Use</h3>
                    <Tabs defaultValue="esm" variant="pills">
                        <TabsList aria-label="Module format">
                            <TabsTrigger value="esm">ES modules</TabsTrigger>
                            <TabsTrigger value="cjs">CommonJS</TabsTrigger>
                            <TabsTrigger value="ts">TypeScript</TabsTrigger>
                        </TabsList>
                        {/* forceMount keeps every variant in the HTML for crawlers and AI agents. */}
                        <TabsContent value="esm" forceMount>
                            <CodeBlock code={quickStart.esm} language="javascript" />
                        </TabsContent>
                        <TabsContent value="cjs" forceMount>
                            <CodeBlock code={quickStart.cjs} language="javascript" />
                        </TabsContent>
                        <TabsContent value="ts" forceMount>
                            <CodeBlock code={quickStart.ts} language="typescript" />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </Section>
    );
}

function Features() {
    return (
        <Section id="features" title="Why use it" intro="A small, boring, dependable building block for anything that touches US addresses.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => (
                    <Card key={feature.title} as="article">
                        <CardHeader>
                            <CardTitle as="h3">{feature.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{feature.body}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </Section>
    );
}

function ApiReference() {
    return (
        <Section
            id="api"
            title="API reference"
            intro="Every export, with its TypeScript signature and a runnable example. All functions are named exports and are also available on the default export."
        >
            <div className="reference-list">
                {api.map((entry) => (
                    <details key={entry.id} className="api-entry" open={entry.id === 'lookup'}>
                        <summary>
                            <span className="reference-name"><code>{entry.name}</code></span>
                            <span className="reference-summary">{entry.summary}</span>
                            <Plus size={18} aria-hidden="true" />
                        </summary>
                        <div id={`api-${entry.id}`} className="reference-body">
                            <h3 className="sr-only">{entry.name} API reference</h3>
                            {entry.since && <Badge variant="outline">Added in {entry.since}</Badge>}
                            <pre tabIndex={0} aria-label={`${entry.name} TypeScript signature`} className="bg-muted text-foreground overflow-x-auto rounded-lg p-3 font-mono text-sm">
                                <code>{entry.signature}</code>
                            </pre>
                            {entry.details && <p className="text-muted-foreground">{entry.details}</p>}
                            <CodeBlock code={entry.example} language="javascript" />
                            <a className="resource-link text-sm" href={`#api-${entry.id}`}>Link to {entry.name}</a>
                        </div>
                    </details>
                ))}
            </div>
        </Section>
    );
}

function Faq() {
    return (
        <Section id="faq" title="Frequently asked questions">
            <div className="reference-list">
                {faq.map((item) => (
                    <details key={item.q} className="faq-entry">
                        <summary>{item.q}<Plus size={18} aria-hidden="true" /></summary>
                        <p>{item.a}</p>
                    </details>
                ))}
            </div>
        </Section>
    );
}

function Data() {
    return (
        <Section
            id="data"
            title="Data sources"
            intro={`${site.zipCount.toLocaleString('en-US')} ZIP codes across ${site.regionCount} states and territories. Last refreshed ${site.dataUpdated}.`}
        >
            <ul className="grid gap-4 sm:grid-cols-3">
                {dataSources.map((source) => (
                    <li key={source.href}>
                        <Card className="h-full">
                            <CardHeader>
                                <CardTitle as="h3">
                                    <a href={source.href} className="text-primary-800 dark:text-primary-300 hover:underline">
                                        {source.name}
                                    </a>
                                </CardTitle>
                                <CardDescription>{source.role}</CardDescription>
                            </CardHeader>
                        </Card>
                    </li>
                ))}
            </ul>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                <a className="resource-link" href="/data/changelog">Dataset changelog</a>
                <a className="resource-link" href="/data/zipcodes.json" download>Download the ZIP code database (JSON)</a>
            </p>
            <p className="text-muted-foreground mt-6 max-w-3xl">
                Coordinates are the approximate center of each ZIP code, good for distance estimates, store locators and
                "near me" search. They are not delivery-point or boundary data. Found a wrong or missing ZIP code?{' '}
                <a href={site.issues} className="text-primary-800 dark:text-primary-300 underline">
                    Open an issue
                </a>
                .
            </p>
        </Section>
    );
}

function Careers() {
    return (
        <section aria-labelledby="careers-title" className="bg-primary-900 dark:bg-primary-950">
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 id="careers-title" className="text-2xl font-extrabold text-white sm:text-3xl">
                        Like building things like this?
                    </h2>
                    <p className="mt-2 max-w-2xl text-lg text-white/90">
                        BlueHive is part of the MIE family. We build healthcare software and share what we can as open
                        source. Come work with us.
                    </p>
                </div>
                <a
                    href={site.careers}
                    className={buttonVariants({ variant: 'secondary', size: 'lg' })}
                    target="_blank"
                    rel="noopener"
                >
                    Join our team
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}

function Footer() {
    const links = [
        { href: site.github, label: 'GitHub' },
        { href: site.npm, label: 'npm' },
        { href: site.issues, label: 'Report an issue' },
        { href: '/llms.txt', label: 'llms.txt' },
        { href: site.careers, label: 'Careers' },
    ];
    return (
        <footer className="border-border border-t">
            <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
                <p>
                    {site.name} is open source under the {site.license} license. Maintained by{' '}
                    <a href={site.bluehive} className="text-foreground underline">
                        BlueHive Health
                    </a>
                    . Based on the original zipcodes package by Dav Glass.
                </p>
                <nav aria-label="Footer">
                    <ul className="flex flex-wrap gap-x-5 gap-y-2">
                        {links.map((link) => (
                            <li key={link.href}>
                                <a href={link.href} className="hover:text-foreground underline-offset-4 hover:underline">
                                    {link.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    );
}

export function App() {
    // Fragment URLs published before the reference became collapsible must still open their examples.
    useEffect(() => {
        const showExample = () => {
            if (!location.hash.startsWith('#api-')) return;
            const target = document.getElementById(location.hash.slice(1));
            const entry = target?.closest('details');
            if (entry && !entry.open) {
                entry.open = true;
                target?.scrollIntoView();
            }
        };
        showExample();
        window.addEventListener('hashchange', showExample);
        return () => window.removeEventListener('hashchange', showExample);
    }, []);
    return (
        <ThemeProvider defaultTheme="system">
            <a
                href="#main"
                className="bg-primary-700 sr-only z-50 rounded-md px-4 py-2 text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
            >
                Skip to content
            </a>
            <Header />
            <main id="main">
                <Hero />
                <Explore />
                <Section
                    id="playground"
                    title="ZIP code playground"
                    intro="Try the library on real ZIP codes. Lookups run locally in your browser."
                >
                    <Playground />
                </Section>
                <QuickStart />
                <Features />
                <DeveloperResources />
                <ApiReference />
                <Data />
                <Faq />
                <Careers />
            </main>
            <Footer />
        </ThemeProvider>
    );
}
