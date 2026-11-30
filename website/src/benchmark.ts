import snapshot from './benchmark-snapshot.json';

export function formatTiming(nanoseconds: number) {
    if (nanoseconds < 1000) return `${Math.round(nanoseconds)} ns`;
    if (nanoseconds < 1e6) return `${Number((nanoseconds / 1000).toPrecision(3))} µs`;
    return `${Number((nanoseconds / 1e6).toPrecision(3))} ms`;
}

function timingFor(call: string) {
    const result = snapshot.results.find((row) => row.call === call);
    if (!result) throw new Error(`Benchmark report is missing ${call}`);
    return formatTiming(result.medianNs);
}

export const benchmarkSummary = {
    lookup: timingFor("lookup('90210')"),
    radius: timingFor('radius(95014, 50)'),
};
