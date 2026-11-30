import { Select } from '@mieweb/ui/components/Select';
import { useMemo, useState } from 'react';
import type { ZipCode } from '@bluehive/zipcodes';

interface MapProps {
    center: ZipCode;
    matches: ZipCode[];
    miles: number;
    haversine: typeof import('@bluehive/zipcodes').haversine;
}

const radians = Math.PI / 180;

export function RadiusMap({ center, matches, miles, haversine }: MapProps) {
    const [selectedZip, setSelectedZip] = useState(center.zip);
    // An azimuthal equidistant projection preserves distance and bearing from the search center.
    const points = useMemo(() => {
        const originLat = center.latitude * radians;
        return matches.map((record) => {
            const lat = record.latitude * radians;
            const delta = (record.longitude - center.longitude) * radians;
            const east = Math.sin(delta) * Math.cos(lat);
            const north = Math.cos(originLat) * Math.sin(lat) - Math.sin(originLat) * Math.cos(lat) * Math.cos(delta);
            const bearing = Math.atan2(east, north);
            const distance = haversine(center.latitude, center.longitude, record.latitude, record.longitude);
            // radius() compares rounded miles. Leave space outside the ring for points that rounded down.
            const scale = distance * 92 / (miles + 0.5);
            return { record, distance, x: Math.sin(bearing) * scale, y: -Math.cos(bearing) * scale };
        }).sort((a, b) => a.distance - b.distance || a.record.zip.localeCompare(b.record.zip));
    }, [center, matches, miles, haversine]);
    const selected = points.find((point) => point.record.zip === selectedZip) ?? points.find((point) => point.record.zip === center.zip);
    if (!selected) return null;
    const ring = 92 * miles / (miles + 0.5);
    const labels = [{ x: 0, y: 0, record: center }];
    for (const point of points) {
        if (labels.length === 5) break;
        if (labels.every((other) => other.record.city !== point.record.city && Math.hypot(other.x - point.x, other.y - point.y) > 48)) {
            labels.push(point);
        }
    }
    return (
        <figure className="border-border bg-muted/40 space-y-3 rounded-xl border p-4" aria-label="ZIP code radius map">
            <svg viewBox="-116 -108 232 226" className="mx-auto block max-h-96 w-full" role="img"
                aria-label={`North-up map of ${matches.length} ZIP code centers within ${miles} miles of ${center.zip}. Use the ZIP selector below to explore each point.`}>
                <circle r={ring} className="fill-primary-100 stroke-primary-500 dark:fill-primary-950" strokeWidth=".8" />
                <circle r={ring / 2} fill="none" className="stroke-primary-400" strokeWidth=".5" strokeDasharray="2 2" />
                <path d={`M 0,-${ring} V ${ring} M -${ring},0 H ${ring}`} className="stroke-primary-400" strokeWidth=".4" />
                <text x="106" y="-95" textAnchor="end" className="fill-foreground text-[9px] font-bold">N ↑</text>
                {points.map(({ record, x, y }) => (
                    <circle key={record.zip} cx={x} cy={y} r="1.8" className="fill-primary-700 dark:fill-primary-300 cursor-pointer"
                        onClick={() => setSelectedZip(record.zip)}>
                        <title>{record.zip} · {record.city}, {record.state}</title>
                    </circle>
                ))}
                {labels.map(({ record, x, y }) => (
                    <text key={record.zip} x={x} y={y - 5} textAnchor={x > 50 ? 'end' : x < -50 ? 'start' : 'middle'}
                        pointerEvents="none" paintOrder="stroke" strokeWidth="2" className="fill-foreground stroke-background text-[8px] font-bold">{record.city}</text>
                ))}
                <circle cx={selected.x} cy={selected.y} r="3.6" fill="none" pointerEvents="none" className="stroke-foreground" strokeWidth="1.3" />
                <text y="111" textAnchor="middle" className="fill-muted-foreground text-[8px]">Outer ring · {miles} miles</text>
            </svg>
            <Select label="Explore a ZIP code on the map" searchable value={selected.record.zip} onValueChange={setSelectedZip}
                options={points.map(({ record, distance }) => ({
                    value: record.zip, label: `${record.zip} · ${record.city}, ${record.state} · ${distance.toFixed(1)} mi`,
                }))} />
            <figcaption className="text-muted-foreground text-sm">
                <a className="resource-link" href={`/zip/${selected.record.zip}`}>{selected.record.zip} ZIP profile</a>
                {' · '}{selected.record.latitude}°, {selected.record.longitude}°
            </figcaption>
        </figure>
    );
}
