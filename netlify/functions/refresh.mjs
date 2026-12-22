import { fromOpenSkin, getJson, loadBuyCS2, OPENSKIN_BATCH_URL } from '../../lib/prices.mjs';

// Lấy giá mới nhất cho đúng những món người dùng đang có, không qua bản giá dùng chung 10 phút.
// Nhiều người bấm trong cùng một phút thì dùng chung một lần tải.
let recent = null;
function latest() {
  if (!recent || Date.now() - recent.at > 60000) {
    const data = loadBuyCS2(undefined, 5000).then(p => new Map(p.items.map(r => [r[0], r])));
    recent = { at: Date.now(), data };
    data.catch(() => { recent = null; });
  }
  return recent.data;
}
async function backup(names) {
  const { data } = await getJson(OPENSKIN_BATCH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: names }),
    timeout: 4000,
  });
  return fromOpenSkin(Object.fromEntries(Object.entries(data || {}).filter(([, v]) => v)));
}

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export default async req => {
  if (req.method !== 'POST') return reply({ error: 'Chỉ nhận POST' }, 405);
  let names;
  try {
    names = (await req.json()).items;
  } catch {
    return reply({ error: 'Dữ liệu gửi lên không hợp lệ' }, 400);
  }
  if (!Array.isArray(names) || !names.length || names.length > 500 || !names.every(n => typeof n === 'string' && n && n.length < 200)) {
    return reply({ error: 'Cần từ 1 đến 500 tên món' }, 400);
  }
  names = [...new Set(names)];
  try {
    const items = await latest().then(
      all => names.map(n => all.get(n)).filter(Boolean),
      e => { console.error(e); return backup(names); },
    );
    return reply({ items });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Chưa lấy được giá mới' }, 502);
  }
};

export const config = { path: '/api/refresh' };
