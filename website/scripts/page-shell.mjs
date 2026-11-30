import { mkdirSync, writeFileSync } from 'node:fs';

export const escapeHtml = (value) =>
    String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Reuse the Vite template so secondary pages receive the same theme, fonts and analytics as the homepage.
export function createPageShell(template, site) {
    // Vite emits the application entry and its preloads one per line. Keep
    // all other template lines, including the stylesheet and analytics.
    const clientAsset = /^\s*(?:<script type="module" crossorigin src="\/assets\/[^"]+"><\/script>|<link rel="modulepreload" crossorigin href="\/assets\/[^"]+"\s*\/?>)\s*$/;
    const staticTemplate = template.split('\n').filter((line) => !clientAsset.test(line)).join('\n');
    const header = `<a class="skip-link" href="#main">Skip to content</a>
        <header class="resource-header"><nav aria-label="Main navigation">
            <a class="resource-wordmark" href="/">zipcodes</a>
            <a href="/directory">Directory</a><a href="/tools/distance">Distance</a><a href="/tools/radius">Radius</a>
        </nav></header>`;
    const footer = `<footer class="resource-footer"><nav aria-label="Resources">
        <a href="/">Developer docs</a><a href="/data/changelog">Dataset changes</a>
        <a href="/security">Security</a><a href="${escapeHtml(site.github)}">GitHub</a>
        </nav></footer>`;
    return ({ path, title, description, body, interactive = false, noindex = false }) => {
        const url = escapeHtml(site.url + path);
        const head = `<title>${escapeHtml(title)}</title>
            <meta name="description" content="${escapeHtml(description)}" />
            <link rel="canonical" href="${url}" />
            <meta property="og:type" content="website" /><meta property="og:url" content="${url}" />
            <meta property="og:title" content="${escapeHtml(title)}" />
            <meta property="og:description" content="${escapeHtml(description)}" />
            ${noindex ? '<meta name="robots" content="noindex,follow" />' : ''}`;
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
