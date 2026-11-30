import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const dataFile = fileURLToPath(new URL('../../data/zipcodes.tsv', import.meta.url));
const imagePath = '/images/zip-atlas.svg';
const width = 600;
const height = 335;
const featuredZips = ['10001', '60601', '90012'];
const contiguousStates = new Set('AL AZ AR CA CO CT DE DC FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));

// Spherical Albers equal-area projection with the standard parallels for the contiguous US.
const rad = Math.PI / 180;
const n = (Math.sin(29.5 * rad) + Math.sin(45.5 * rad)) / 2;
const c = Math.cos(29.5 * rad) ** 2 + 2 * n * Math.sin(29.5 * rad);
function project(longitude: number, latitude: number) {
    const rho = Math.sqrt(c - 2 * n * Math.sin(latitude * rad)) / n;
    const angle = n * (longitude + 96) * rad;
    return { x: width / 2 + 695 * rho * Math.sin(angle), y: height / 2 + 695 * (rho * Math.cos(angle) - 1.285) };
}

export function buildAtlas() {
    const grid = new Map<number, number>();
    const resolution = 3;
    const columns = Math.ceil(width / resolution);
    const features = new Map<string, { zip: string; city: string; state: string; latitude: number; longitude: number; left: number; top: number }>();
    for (const row of readFileSync(dataFile, 'utf8').trimEnd().split('\n').slice(1)) {
        const [zip, lat, lon, city, state] = row.split('\t') as [string, string, string, string, string];
        if (!contiguousStates.has(state)) continue;
        const latitude = Number(lat), longitude = Number(lon);
        const { x, y } = project(longitude, latitude);
        const key = Math.round(y / resolution) * columns + Math.round(x / resolution);
        grid.set(key, (grid.get(key) ?? 0) + 1);
        if (featuredZips.includes(zip)) {
            features.set(zip, { zip, city, state, latitude, longitude, left: 100 * x / width, top: 100 * y / height });
        }
    }

    // One path per density band keeps tens of thousands of ZIP records out of both the DOM and the JS bundle.
    const bands = ['', '', '', ''];
    for (const [cell, count] of grid) {
        const level = Math.min(3, Math.floor(Math.log2(count)));
        bands[level] += `M${cell % columns * resolution} ${Math.floor(cell / columns) * resolution}v.01`;
    }
    const dots = bands.map((path, i) => `<path d="${path}" opacity="${0.6 + i * 0.13}" stroke-width="${1.75 + i * 0.18}"/>`);
    const graticule: string[] = [];
    function line(lon: number, lat: number, dx: number, dy: number, steps: number) {
        const points = [];
        for (let i = 0; i <= steps; i++) {
            const { x, y } = project(lon + dx * i, lat + dy * i);
            points.push(`${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        graticule.push(points.join(''));
    }
    for (let lon = -140; lon <= -50; lon += 10) line(lon, 10, 0, 1, 55);
    for (let lat = 20; lat <= 60; lat += 10) line(-145, lat, 1, 0, 100);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none" stroke="white">
<path d="${graticule.join('')}" stroke-width=".7" opacity=".18"/>
<g stroke-linecap="round">${dots.join('')}</g></svg>`;
    const locations = featuredZips.map((zip) => {
        const location = features.get(zip);
        if (!location) throw new Error(`Missing featured atlas location ${zip}`);
        return location;
    });
    return { svg, locations };
}

export function zipAtlasPlugin(): Plugin {
    const { svg, locations } = buildAtlas();
    return {
        name: 'zip-coordinate-atlas',
        config: () => ({ define: { __ZIP_ATLAS_LOCATIONS__: JSON.stringify(locations) } }),
        configureServer(server) {
            server.middlewares.use(imagePath, (_req, res) => {
                res.setHeader('Content-Type', 'image/svg+xml');
                res.end(svg);
            });
        },
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: imagePath.slice(1), source: svg });
        },
    };
}
