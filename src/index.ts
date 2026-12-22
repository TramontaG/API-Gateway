import { edgeOptions } from './connect';
import { ROUTES } from './Router/routes';
import { createGateway } from './server';

createGateway(ROUTES, edgeOptions(ROUTES)).listen(8000);
