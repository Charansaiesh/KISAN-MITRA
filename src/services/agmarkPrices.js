// Bound provider requests to the crops in the portal's price selector.
const supported = new Set([
  'Wheat', 'Paddy', 'Mustard', 'Gram', 'Maize', 'Cotton', 'Onion', 'Potato', 'Turmeric', 'Chilli'
]);
const cache = new Map();

async function loadPrices(crop, key) {
  const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
  url.search = new URLSearchParams({
    'api-key': key, format: 'json', limit: '120', 'filters[commodity]': crop
  });

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4500), redirect: 'error' });
    if (!response.ok) return [];
    const { records } = await response.json();
    if (!Array.isArray(records)) return [];

    // Never pass the provider's request URL, diagnostics or metadata to clients.
    return records.slice(0, 120).map(row => ({
      mandi: row.market, district: row.district, state: row.state,
      min: Number(row.min_price), max: Number(row.max_price), modal: Number(row.modal_price)
    })).filter(row =>
      [row.mandi, row.district, row.state].every(value =>
        typeof value === 'string' && !value.includes(key) && !/[<>]/.test(value)) &&
      [row.min, row.max, row.modal].every(Number.isFinite)
    );
  } catch {
    // Provider errors can contain the full URL. Use the existing price fallback.
    return [];
  }
}

module.exports = function agmarkPrices(crop) {
  const key = process.env.AGMARK_API_KEY?.trim();
  if (!key || !supported.has(crop)) return [];
  const cached = cache.get(crop);
  if (cached && cached.expires > Date.now()) return cached.result;
  const result = loadPrices(crop, key);
  cache.set(crop, { result, expires: Date.now() + 60_000 });
  return result;
};
