// Lấy bảng giá và rút gọn thành các dòng mà trang web dùng. Giá giữ nguyên CNY gốc của sàn.
// Nguồn chính là BuyCS2, nếu lỗi thì chuyển sang OpenSkin.
export const BUYCS2_URL = 'https://item.buycs2.com/api/items';
export const OPENSKIN_URL = 'https://api-v2.openskin.dev/v1/prices/all';
export const OPENSKIN_BATCH_URL = 'https://api-v2.openskin.dev/v1/prices/batch';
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

export function fromOpenSkin(data, info = () => ['', '']) {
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

const positive = v => (typeof v === 'number' && v > 0 ? v : null);

// BuyCS2 để mỗi phase Doppler thành một món riêng, tên có đuôi " - [Ruby]". Gom lại vào món gốc.
export function fromBuyCS2(list, info = () => ['', '']) {
  const rows = new Map(), phases = new Map();
  for (const item of list) {
    const p = Object.fromEntries((item.sellingPriceList || []).map(x => [x.platform, x]));
    const b = p.buff || {}, y = p.youpin || {};
    const ba = positive(b.price), ya = positive(y.price);
    if (!ba && !ya) continue;
    const m = / - \[(.+)\]$/.exec(item.marketHashName);
    if (m) {
      const base = item.marketHashName.slice(0, m.index);
      if (!phases.has(base)) phases.set(base, {});
      phases.get(base)[m[1]] = [ba, ya];
      continue;
    }
    const time = x => (x.updatedAt ? Math.floor(Date.parse(x.updatedAt) / 60000) : null);
    rows.set(item.marketHashName, [
      item.marketHashName, ...info(item.marketHashName),
      ba, positive(b.price_order), b.sell_num ?? null, ba ? time(b) : null,
      ya, y.sell_num ?? null, ya ? time(y) : null,
      linkId(b.link, /goods\/(\d+)/), linkId(y.link, /templateId=(\d+)/), null,
    ]);
  }
  for (const [name, d] of phases) {
    const row = rows.get(name);
    if (row) row[12] = Object.fromEntries(Object.keys(d).sort().map(k => [k, d[k]]));
  }
  return [...rows.values()];
}

export async function getJson(url, { timeout = 12000, ...options } = {}) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`${new URL(url).host} trả về ${r.status}`);
  return r.json();
}

const enough = items => {
  if (items.length < 15000) throw new Error(`Bảng giá thiếu bất thường (${items.length} món)`);
  return items;
};

export async function loadBuyCS2(info, timeout = 6000) {
  const raw = await getJson(BUYCS2_URL, { timeout });
  return { source: 'BuyCS2', time: new Date(raw.cachedAt || raw.timestamp).toISOString(), items: enough(fromBuyCS2(raw.data, info)) };
}

async function loadOpenSkin(info) {
  const raw = await getJson(OPENSKIN_URL);
  return { source: 'OpenSkin', time: new Date(raw.updated_at).toISOString(), items: enough(fromOpenSkin(raw.data, info)) };
}

export async function fetchPrices(info) {
  const [p, fx] = await Promise.all([
    loadBuyCS2(info).catch(e => {
      console.error(e);
      return loadOpenSkin(info);
    }),
    getJson(FX_URL),
  ]);
  const { CNY, VND } = fx.rates;
  if (!(CNY > 0 && VND > 0)) throw new Error('Thiếu tỷ giá');
  return { meta: { time: p.time, source: p.source, usd: 1 / CNY, vnd: VND / CNY }, items: p.items };
}
