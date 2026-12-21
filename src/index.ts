import { ROUTES } from './Router/routes';
import { createGateway } from './server';

createGateway(ROUTES).listen(8000);
