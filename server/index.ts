import { createApp } from './app';
import { BRAND } from '../src/config/brand';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';

const app = createApp();
app.listen(port, host, () => {
  console.log(`${BRAND.name} API listening on http://${host}:${port}`);
});
