import { fetchPrices } from '../../lib/prices.mjs';

// Mọi người xem dùng chung một bản giá được Netlify giữ lại 10 phút, nên nguồn giá không bị gọi dồn dập.
export default async () => {
  try {
    return new Response(JSON.stringify(await fetchPrices()), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'netlify-cdn-cache-control': 'public, durable, s-maxage=600, stale-while-revalidate=86400',
      },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: 'Chưa lấy được giá mới' }), {
      status: 502,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
};

export const config = { path: '/api/prices' };
