import express from 'express';
import type { Request } from 'express';
import { createServer } from 'node:http';
import type { Socket } from 'node:net';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { setupProxies } from './Proxy';
import type { ProxyRoute } from './Proxy';

const discoveryPaths = [
	'/.well-known/oauth-protected-resource/wpp/mcp',
	'/.well-known/oauth-authorization-server/wpp/oauth',
	'/.well-known/oauth-protected-resource/wpp/connect/mcp',
	'/.well-known/oauth-authorization-server/wpp/connect/oauth',
];
const automateEvents = '/wpp/automate/v1/events';

export const createGateway = (
	routes: ProxyRoute[],
	{
		legacyTarget = 'http://127.0.0.1:4890',
		connectEnabled = process.env.KOZZ_API_ENABLED === 'true',
		connectPort = 4891,
		panelPort = undefined as number | undefined,
	} = {}
) => {
	if (
		panelPort !== undefined &&
		(connectEnabled ||
			!Number.isInteger(panelPort) ||
			panelPort < 1 ||
			panelPort > 65535)
	)
		throw new Error('Invalid panel selector');
	const target =
		panelPort === undefined ? legacyTarget : 'http://127.0.0.1:' + panelPort;
	const app = express();
	app.use('/', (req, _res, next) => {
		// OAuth callbacks and discovery must not log query credentials.
		const url = /^\/(wpp(?:\/|\?|$)|\.well-known\/oauth-)/.test(req.url)
			? req.path
			: req.url;
		console.log(`[${new Date().toISOString()}] ${url}`);
		next();
	});
	app.get(/^\/wpp$/, (_req, res) => res.redirect(308, '/wpp/'));
	app.get(/^\/machine-ai-chatbot$/, (_req, res) =>
		res.redirect(308, '/machine-ai-chatbot/')
	);

	if (connectEnabled) {
		const connectProxy = require('../../kozz/instances/kozz-api/src/gateway.cjs');
		app.use(connectProxy(createProxyMiddleware, connectPort));
	}
	setupProxies(app, [
		...discoveryPaths.map(source => ({
			source,
			target,
			changeOrigin: false,
			pathRewrite: source,
		})),
		...routes.map(route => (route.source === '/wpp' ? { ...route, target } : route)),
	]);

	const server = createServer(app);
	const automateProxy = createProxyMiddleware(automateEvents, {
		target,
		changeOrigin: false,
		pathRewrite: { '^/wpp': '' },
	});
	server.on('upgrade', (req, socket, head) => {
		if (req.url?.split('?')[0] === automateEvents)
			automateProxy.upgrade?.(req as Request, socket as Socket, head);
	});
	return server;
};
