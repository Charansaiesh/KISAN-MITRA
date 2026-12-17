const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');

// This script runs in its own process, without credentials or a live database.
process.env.SUPABASE_URL = '';
process.env.JWT_SECRET = '  ';
assert.throws(() => require('../src/config/jwt'), /JWT_SECRET is required/);
process.env.JWT_SECRET = randomBytes(32).toString('hex');
assert.equal(require('../src/config/jwt'), process.env.JWT_SECRET);

const { getPrices } = require('../src/controllers/mandis.controller');
async function prices(crop) {
  return getPrices({ query: { crop } }, { json: body => body }, err => { throw err; });
}

test('market prices keep credentials and provider metadata on the server', async t => {
  const key = randomBytes(32).toString('hex');
  let request;
  t.mock.method(globalThis, 'fetch', async url => {
    request = url;
    return {
      ok: true,
      json: async () => ({
        url: url.href,
        records: [{
          market: 'Central', district: 'East', state: 'West',
          min_price: '100', max_price: '110', modal_price: '105', extra: key
        }]
      })
    };
  });
  process.env.AGMARK_API_KEY = '';
  assert.ok((await prices('Wheat')).records.length);
  assert.equal(request, undefined);

  process.env.AGMARK_API_KEY = key;
  const result = await prices('Wheat');
  assert.equal(request.origin, 'https://api.data.gov.in');
  assert.equal(request.searchParams.get('filters[commodity]'), 'Wheat');
  assert.ok(request.searchParams.get('api-key') === key);
  assert.equal(result.source, 'AGMARKNET');
  assert.equal(result.records[0].modal, 105);
  assert.ok(!JSON.stringify(result).includes(key));
});

test('provider failures fall back without exposing the request URL', async t => {
  const key = randomBytes(32).toString('hex');
  process.env.AGMARK_API_KEY = key;
  const provider = t.mock.method(globalThis, 'fetch', async url => { throw Error(url.href); });
  const result = await prices('Onion');
  assert.equal(provider.mock.callCount(), 1);
  assert.ok(result.records.length);
  assert.ok(!JSON.stringify(result).includes(key));
});
