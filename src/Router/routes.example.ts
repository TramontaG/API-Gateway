import type { ProxyRoute } from '../Proxy';

// Copy to routes.ts and append the other routes supplied by the host.
export const ROUTES: ProxyRoute[] = [
	{ source: '/wpp', target: 'http://127.0.0.1:4890', changeOrigin: false },
];
