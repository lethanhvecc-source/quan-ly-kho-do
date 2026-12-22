// Lấy bảng giá OpenSkin và rút gọn thành các dòng mà trang web dùng. Giá giữ nguyên CNY gốc của sàn.
export const PRICES_URL = 'https://api-v2.openskin.dev/v1/prices/all';
export const FX_URL = 'https://open.er-api.com/v6/latest/USD';

const cny = (m, k) => {
  const v = m?.native_currency?.[k];
  return typeof v === 'number' && v > 0 ? v : null;
};
const minutes = m => (m?.updated_at ? Math.floor(Date.parse(m.updated_at) / 60000) : null);
const linkId = (url, re) => {
  const m = re.exec(url || '');
  return m ? Number(m[1]) : null;
};

export function compact(data, info = () => ['', '']) {
  const rows = [];
  for (const [name, v] of Object.entries(data)) {
    const b = v.buff || {}, y = v.youpin || {};
    const ba = cny(b, 'ask'), ya = cny(y, 'ask');
    if (!ba && !ya) continue;
    const phases = {};
    [b, y].forEach((m, k) => {
      for (const p of m.patterns || []) {
        if (/^(Phase \d|Ruby|Sapphire|Black Pearl|Emerald)/.test(p.pattern) && cny(p, 'ask')) {
          (phases[p.pattern] ||= [null, null])[k] = cny(p, 'ask');
        }
      }
    });
    const keys = Object.keys(phases).sort();
    rows.push([
      name, ...info(name),
      ba, cny(b, 'bid'), b.ask_volume ?? null, ba ? minutes(b) : null,
      ya, y.ask_volume ?? null, ya ? minutes(y) : null,
      linkId(v.links?.buff, /goods\/(\d+)/), linkId(v.links?.youpin, /templateId=(\d+)/),
      keys.length ? Object.fromEntries(keys.map(k => [k, phases[k]])) : null,
    ]);
  }
  return rows;
}

async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${new URL(url).host} trả về ${r.status}`);
  return r.json();
}

export async function fetchPrices(info) {
  const [raw, fx] = await Promise.all([getJson(PRICES_URL), getJson(FX_URL)]);
  const items = compact(raw.data, info);
  if (items.length < 15000) throw new Error(`Bảng giá thiếu bất thường (${items.length} món)`);
  const { CNY, VND } = fx.rates;
  if (!(CNY > 0 && VND > 0)) throw new Error('Thiếu tỷ giá');
  return { meta: { time: new Date(raw.updated_at).toISOString(), usd: 1 / CNY, vnd: VND / CNY }, items };
}
