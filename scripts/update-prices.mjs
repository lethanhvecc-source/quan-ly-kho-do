// Làm mới bản giá dự phòng trong public/. Chạy: npm run update-prices
import { readFile, writeFile } from 'node:fs/promises';
import { fetchPrices } from '../lib/prices.mjs';

const dir = new URL('../public/', import.meta.url);
const old = new Map(JSON.parse(await readFile(new URL('items.json', dir), 'utf8')).map(r => [r[0], [r[1], r[2]]]));
const { meta, items } = await fetchPrices(n => old.get(n) || ['', '']);
await writeFile(new URL('items.json', dir), '[\n' + items.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
await writeFile(new URL('meta.json', dir), JSON.stringify([meta]) + '\n');
console.log(`Đã cập nhật ${items.length} món, giá lúc ${meta.time}`);
