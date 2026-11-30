// Cloudflare Pages serves the other routes as static assets (see _routes.json).
// The builder uses the same function to pack prerendered documents together.
export function directoryShard(path) {
    let hash = 2166136261;
    for (let i = 0; i < path.length; i++) {
        hash = Math.imul(hash ^ path.charCodeAt(i), 16777619);
    }
    return '/directory-data/' + ((hash >>> 0) % 2048) + '.bin';
}

const pageHeaders = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname.replace(/\/$/, '');
        if (path !== '/zip' && !path.startsWith('/zip/') && !path.startsWith('/city/')) {
            return env.ASSETS.fetch(request);
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
        }
        if (url.pathname !== path) {
            url.pathname = path;
            return Response.redirect(url, 308);
        }
        if (path === '/zip') {
            const zip = url.searchParams.get('code') || '';
            if (/^\d{5}$/.test(zip)) return Response.redirect(new URL('/zip/' + zip, url), 302);
        }
        if (/^\/zip\/\d{5}$/.test(path) || /^\/city\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) {
            const asset = await env.ASSETS.fetch(new URL(directoryShard(path), url));
            if (asset.ok) {
                const documents = await new Response(asset.body.pipeThrough(new DecompressionStream('gzip'))).json();
                if (Object.hasOwn(documents, path)) {
                    return new Response(request.method === 'HEAD' ? null : documents[path], { headers: pageHeaders });
                }
            } else if (asset.status !== 404) {
                throw new Error('Could not load the geographic directory');
            }
        }
        const missing = await env.ASSETS.fetch(new URL('/404', url));
        return new Response(request.method === 'HEAD' ? null : missing.body, { status: 404, headers: pageHeaders });
    },
};
