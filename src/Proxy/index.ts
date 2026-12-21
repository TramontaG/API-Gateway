import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Express } from 'express';
export type ProxyRoute = {
	source: string;
	target: string;
	changeOrigin: boolean;
	socketIo?: boolean;
	pathRewrite?: string;
};

export const setupProxies = (app: Express, routes: ProxyRoute[]) => {
	routes.forEach(({ source, target, changeOrigin, socketIo, pathRewrite }) => {
		app.use(
			source,
			createProxyMiddleware({
				target,
				changeOrigin,
				ws: socketIo ?? false,
				pathRewrite: {
					[`^${source}`]: pathRewrite ?? '',
				},
			})
		);
	});
};
