// Server entry used only at build time to prerender the page to static HTML.
import { StrictMode } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { App } from './App';
import { ToolPage, type Tool } from './ToolPage';
import { SecurityPage, BenchmarksPage } from './components/DeveloperResources';

export { api, faq, site, tools } from './content';
export { codes, states, nearest } from '@bluehive/zipcodes';

export function renderTool(tool: Tool) {
    return renderToString(<StrictMode><ToolPage tool={tool} /></StrictMode>);
}

export function renderDeveloperPage(path: '/security' | '/benchmarks') {
    return renderToStaticMarkup(path === '/security' ? <SecurityPage /> : <BenchmarksPage />);
}

export function render(): string {
    return renderToString(
        <StrictMode>
            <App />
        </StrictMode>,
    );
}
