import express from 'express';
import type { Request } from 'express';
import type { Socket } from 'node:net';
import https from 'https';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { setupProxies } from './Proxy';
import { ROUTES } from './Router/routes';
import fs from 'fs';

const app = express();
const httpsApp = express();
const port = 8000;

[app, httpsApp].forEach(instance => {
	instance.use('/', (req, res, next) => {
		// OAuth callbacks/authorization requests carry codes and state in queries.
		// Log only the route path for the private WhatsApp service and discovery.
		const url = /^\/(wpp(?:\/|\?|$)|\.well-known\/oauth-)/.test(req.url) ? req.path : req.url;
		console.log(`[${new Date().toISOString()}] ${url}`);

		next();
	});
});

app.get(/^\/wpp$/, (_req, res) => {
	res.redirect(308, '/wpp/');
});

app.get(/^\/machine-ai-chatbot$/, (_req, res) => {
	res.redirect(308, '/machine-ai-chatbot/');
});

// Keep old paths available while the independent Connect service is staged.
if (process.env.KOZZ_API_ENABLED === 'true') {
	const connectProxy = require('../../kozz/instances/kozz-api/src/gateway.cjs');
	app.use(connectProxy(createProxyMiddleware));
}

setupProxies(app, [
	...['/.well-known/oauth-protected-resource/wpp/mcp', '/.well-known/oauth-authorization-server/wpp/oauth', '/.well-known/oauth-protected-resource/wpp/connect/mcp', '/.well-known/oauth-authorization-server/wpp/connect/oauth'].map(source => ({ source, target: 'http://127.0.0.1:4890', changeOrigin: false, pathRewrite: source })),
	...ROUTES,
]);

const server = app.listen(port);
const automateEvents = '/wpp/automate/v1/events';
const automateProxy = createProxyMiddleware(automateEvents, {
	target: 'http://127.0.0.1:4890',
	changeOrigin: false,
	pathRewrite: { '^/wpp': '' },
});
server.on('upgrade', (req, socket, head) => {
	if (req.url?.split('?')[0] === automateEvents)
		automateProxy.upgrade?.(req as Request, socket as Socket, head);
});
