import { Calculator } from './components/Playground';
import { tools } from './content';

export type Tool = keyof typeof tools;

export function ToolPage({ tool }: { tool: Tool }) {
    const { title, description, explanation } = tools[tool];
    const other = tool === 'distance' ? 'radius' : 'distance';
    return <>
        <h1>{title}</h1>
        <p className="text-muted-foreground text-lg">{description}</p>
        <div className="border-border bg-card mt-6 max-w-3xl rounded-xl border p-4 sm:p-6">
            <Calculator tool={tool} />
        </div>
        <h2>How the calculation works</h2>
        <p>{explanation}</p>
        <p><a href={`/tools/${other}`}>{tools[other].title}</a> · <a href="/directory">Browse the ZIP code directory</a></p>
    </>;
}
