import { mkdirSync, writeFileSync } from 'node:fs';

export const escapeHtml = (value) =>
    String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function jsonLdScript(data) {
    return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export function pageMetadata(site, { path, title, description, noindex = false }) {
    const name = escapeHtml(site.brandName);
    const heading = escapeHtml(title);
    const summary = escapeHtml(description);
    const url = escapeHtml(site.url + path);
    const image = escapeHtml(site.url + '/social/zipcodes.png');
    const base = `<title>${heading}</title>
        <meta name="description" content="${summary}" />
        <meta name="robots" content="${noindex ? 'noindex,follow' : 'max-image-preview:large'}" />`;
    if (path === '/404') return base;

    return `${base}
        <link rel="canonical" href="${url}" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="${name}" />
        <meta property="og:title" content="${heading}" />
        <meta property="og:description" content="${summary}" />
        <meta property="og:url" content="${url}" />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="${name}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="${image}" />
        <meta name="twitter:image:alt" content="${name}" />`;
}

// Reuse the Vite template so secondary pages receive the same theme, fonts and analytics as the homepage.
export function createPageShell(template, site) {
    // Vite emits the application entry and its preloads one per line. Keep
    // all other template lines, including the stylesheet and analytics.
    const clientAsset = /^\s*(?:<script type="module" crossorigin src="\/assets\/[^"]+"><\/script>|<link rel="modulepreload" crossorigin href="\/assets\/[^"]+"\s*\/?>)\s*$/;
    const staticTemplate = template.split('\n').filter((line) => !clientAsset.test(line)).join('\n');
    const header = `<a class="skip-link" href="#main">Skip to content</a>
        <header class="resource-header"><nav aria-label="Main navigation">
            <a class="resource-wordmark" href="/"><img src="/favicon.svg" alt="" width="30" height="30">zipcodes</a>
            <a href="/directory">Directory</a><a href="/tools/distance">Distance</a><a href="/tools/radius">Radius</a>
        </nav></header>`;
    const footer = `<footer class="resource-footer"><nav aria-label="Resources">
        <a href="/">Developer docs</a><a href="/data/changelog">Dataset changes</a>
        <a href="/security">Security</a><a href="${escapeHtml(site.github)}">GitHub</a>
        </nav></footer>`;
    return ({ body, interactive = false, structuredData, ...metadata }) => {
        const head = pageMetadata(site, metadata) + (structuredData ? '\n' + jsonLdScript(structuredData) : '');
        const main = interactive ? `<div id="root">${body}</div>` : body;
        const content = `${header}<main id="main" class="resource-page">${main}</main>${footer}`;
        return (interactive ? template : staticTemplate)
            .replace('<!--seo-head-->', () => head)
            .replace('<div id="root"><!--app-html--></div>', () => content);
    };
}

// Cloudflare Pages serves /tools/radius.html at the canonical /tools/radius.
export function writePage(dist, path, html) {
    const file = new URL(`.${path}.html`, dist);
    mkdirSync(new URL('.', file), { recursive: true });
    writeFileSync(file, html);
}
