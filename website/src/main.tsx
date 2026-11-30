import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { ToolPage } from './ToolPage';
import './styles.css';

const container = document.getElementById('root') as HTMLElement;
const path = window.location.pathname.replace(/\/$/, '');
const tool = path === '/tools/radius' ? 'radius' : path === '/tools/distance' ? 'distance' : null;
const app = (
    <StrictMode>
        {tool ? <ToolPage tool={tool} /> : <App />}
    </StrictMode>
);

// Production pages are prerendered (see scripts/prerender.mjs), so hydrate them.
// The development template contains only a prerender marker comment.
if (container.childElementCount > 0) {
    hydrateRoot(container, app);
} else {
    createRoot(container).render(app);
}
