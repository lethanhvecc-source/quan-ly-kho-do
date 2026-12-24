import { getJson } from '../../lib/prices.mjs';

// Lịch sử giá (USD) từ OpenSkin. BUFF163 và YouPin có từ cuối tháng 6/2026, Steam có đủ năm.
const URL_HISTORY = 'https://api-v2.openskin.dev/v1/history/batch';
const KINDS = {
  hourly: { markets: ['buff', 'youpin'], interval: 'hourly', days: 8 },
  daily: { markets: ['buff', 'youpin'], interval: 'daily', days: 366 },
  steam: { markets: ['steam'], interval: 'daily', days: 372 },
};
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function load(marketplace, { interval, days }, items) {
  const from = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const { data } = await getJson(URL_HISTORY, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items, marketplace, interval, from }),
    timeout: 9000,
  });
  // Mỗi điểm gồm phút (tính từ 1970) và giá USD.
  return Object.fromEntries(Object.entries(data || {}).map(([name, points]) => [
    name,
    (points || []).filter(p => p.price > 0).map(p => [Math.floor(Date.parse(p.timestamp) / 60000), Number(p.price.toFixed(4))]),
  ]));
}

export default async req => {
  if (req.method !== 'POST') return reply({ error: 'Chỉ nhận POST' }, 405);
  let body;
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'Dữ liệu gửi lên không hợp lệ' }, 400);
  }
  const names = body?.items, kind = Object.hasOwn(KINDS, body?.kind) ? KINDS[body.kind] : null;
  if (!kind || !Array.isArray(names) || !names.length || names.length > 200 || !names.every(n => typeof n === 'string' && n && n.length < 200)) {
    return reply({ error: 'Cần loại lịch sử và từ 1 đến 200 tên món' }, 400);
  }
  try {
    const items = [...new Set(names)];
    const all = await Promise.all(kind.markets.map(m => load(m, kind, items)));
    return reply({ data: Object.fromEntries(kind.markets.map((m, i) => [m, all[i]])) });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Chưa lấy được lịch sử giá' }, 502);
  }
};

export const config = { path: '/api/history' };
