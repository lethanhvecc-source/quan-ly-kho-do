import { getJson, BUYCS2_URL, OPENSKIN_BATCH_URL } from '../../lib/prices.mjs';

// Trả về địa chỉ hình trên máy chủ ảnh của Steam cho từng món. Trang lưu lại nên mỗi món chỉ hỏi một lần.
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const PHASE = / - \[.+\]$/;

let all = null;
function buycs2Images() {
  if (!all || Date.now() - all.at > 3600000) {
    const data = getJson(BUYCS2_URL, { timeout: 6000 }).then(r => new Map(r.data.map(i => [i.marketHashName, i.imageUrl])));
    all = { at: Date.now(), data };
    data.catch(() => { all = null; });
  }
  return all.data;
}
async function openSkinImages(names) {
  if (!names.length) return {};
  const { data } = await getJson(OPENSKIN_BATCH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: names }),
    timeout: 3000,
  });
  return Object.fromEntries(Object.entries(data || {}).map(([n, v]) => [n, v?.icon_url]));
}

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
  const images = {};
  const found = await openSkinImages(names.filter(n => !PHASE.test(n))).catch(e => (console.error(e), {}));
  for (const n of names) if (found[n]) images[n] = found[n];
  const rest = names.filter(n => !images[n]);
  if (rest.length) {
    const map = await buycs2Images().catch(e => (console.error(e), new Map()));
    for (const n of rest) if (map.get(n)) images[n] = map.get(n);
  }
  return reply({ images });
};

export const config = { path: '/api/images' };
