import { Radio, RadioGroup } from '@mieweb/ui/components/Radio';
import { ArrowUpRight, ScanLine } from 'lucide-react';
import { atlasCopy } from '../content';
import '../atlas.css';

// The build supplies only the featured locations. The nationwide point layer is a static image.
declare const __ZIP_ATLAS_LOCATIONS__: ReadonlyArray<{
    zip: string; city: string; state: string; latitude: number; longitude: number; left: number; top: number;
}>;

export function ZipAtlas() {
    return (
        <figure className="zip-atlas">
            <figcaption className="atlas-heading">
                <span><ScanLine size={17} aria-hidden="true" />{atlasCopy.title}</span>
                <small>{atlasCopy.region}</small>
            </figcaption>
            <div className="atlas-plot" role="img" aria-label={atlasCopy.description}>
                <span className="atlas-dots" />
                {__ZIP_ATLAS_LOCATIONS__.map(({ zip, left, top }, i) => (
                    <span key={zip} data-atlas-spot={i} className="atlas-pin" aria-hidden="true"
                        style={{ left: `${left}%`, top: `${top}%` }}>
                        <span>{zip}</span>
                    </span>
                ))}
            </div>
            <div className="atlas-readout" aria-live="polite" aria-atomic="true">
                {__ZIP_ATLAS_LOCATIONS__.map(({ zip, city, state, latitude, longitude }, i) => (
                    <div key={zip} data-atlas-spot={i} className="atlas-place">
                        <a href={`/zip/${zip}`} aria-label={`${atlasCopy.profile}: ${zip}, ${city}, ${state}`}>
                            {zip}<ArrowUpRight size={18} aria-hidden="true" />
                        </a>
                        <div>
                            <strong>{city}, {state}</strong>
                            <small>{latitude.toFixed(4)}° N · {Math.abs(longitude).toFixed(4)}° W</small>
                        </div>
                    </div>
                ))}
            </div>
            <RadioGroup name="atlas-city" label={atlasCopy.selector} defaultValue="0" orientation="horizontal" size="sm" className="atlas-options">
                {__ZIP_ATLAS_LOCATIONS__.map(({ city, zip }, i) => <Radio key={zip} value={String(i)} label={city} />)}
            </RadioGroup>
        </figure>
    );
}
