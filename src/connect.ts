import type { ProxyRoute } from './Proxy';

export function edgeOptions(routes: ProxyRoute[], env = process.env) {
	const matches = routes.filter(route => /^\/wpp(?:\/|$)/i.test(route.source));
	const [panel] = matches;
	if (
		matches.length !== 1 ||
		panel.source !== '/wpp' ||
		panel.changeOrigin !== false ||
		panel.socketIo ||
		panel.pathRewrite ||
		!/^http:\/\/(?:127\.0\.0\.1|localhost):[1-9]\d{0,4}$/.test(panel.target)
	)
		throw new Error('Expected one local /wpp route preserving Host.');
	const legacyTarget = new URL(panel.target).origin;
	if (new URL(legacyTarget).port === '8000')
		throw new Error('Recursive /wpp proxy.');
	const switchValue = env.KOZZ_API_ENABLED ?? 'false';
	if (!['true', 'false'].includes(switchValue))
		throw new Error('Invalid KOZZ_API_ENABLED');
	const target = env.KOZZ_PANEL_PORT;
	if (
		target !== undefined &&
		(!/^[1-9]\d{0,4}$/.test(target) ||
			Number(target) > 65535 ||
			[8000, 4891, Number(new URL(legacyTarget).port)].includes(Number(target)))
	)
		throw new Error('Invalid KOZZ_PANEL_PORT');
	if (target !== undefined && switchValue === 'true')
		throw new Error(
			'Select either the complete panel or the partial account proxy.'
		);
	return {
		legacyTarget,
		connectEnabled: switchValue === 'true',
		panelPort: target ? Number(target) : undefined,
	};
}
