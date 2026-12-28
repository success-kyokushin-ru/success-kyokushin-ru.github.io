import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../integrations/worker.js';
const origin = 'https://club.example';
const env = { ALLOWED_ORIGIN:origin };
test('внешний API разрешает только настроенный origin', async () => {
  const denied = await worker.fetch(new Request('https://api.example/api/config', { headers:{Origin:'https://other.example'} }), env, {});
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
  const allowed = await worker.fetch(new Request('https://api.example/api/config', { headers:{Origin:origin} }), env, {});
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal((await allowed.json()).delivery, 'sms');
});
test('внешний API не заявляет о доставке без Telegram или rate limiter', async () => {
  const req = () => new Request('https://api.example/api/applications', {method:'POST', headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});
  assert.equal((await worker.fetch(req(), env, {})).status, 503);
  assert.equal((await worker.fetch(req(), {...env,TELEGRAM_BOT_TOKEN:'test',TELEGRAM_CHAT_ID:'test'}, {})).status, 503);
});
test('счётчик без D1 не выдаёт число и отклоняет посторонние источники', async () => {
  const request = (from, id='12345678-1234-4234-8234-123456789abc') => new Request('https://api.example/api/visitors', { method:'POST', headers:{Origin:from,'Content-Type':'application/json'}, body:JSON.stringify({id}) });
  assert.equal((await worker.fetch(request(origin), env, {})).status, 503);
  assert.equal((await worker.fetch(request('https://other.example'), env, {})).status, 403);
  assert.equal((await worker.fetch(request(origin, 'invalid'), {...env,VISITORS_DB:{}}, {})).status, 400);
});
test('счётчик записывает браузер один раз и возвращает фактическое число', async () => {
  const seen = new Set();
  const db = { prepare(query) { return {
    bind(id) { return { async run() { seen.add(id); } }; },
    async first() { return {total:seen.size}; },
  }; } };
  const request = id => new Request('https://api.example/api/visitors', {method:'POST', headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({id})});
  for (const id of ['12345678-1234-4234-8234-123456789abc','12345678-1234-4234-8234-123456789abc','12345678-1234-4234-8234-123456789abd']) {
    const response = await worker.fetch(request(id), {...env,VISITORS_DB:db}, {});
    assert.equal(response.status, 200);
  }
  assert.equal(seen.size, 2);
});
test('лента ВК сохраняет последнюю удачную ленту в KV и отдаёт её при сбое VK', async () => {
  const originalFetch = globalThis.fetch;
  const originalCaches = globalThis.caches;
  const cacheStore = new Map();
  const kvStore = new Map();
  const kv = {
    async get(key, type) { const value = kvStore.get(key); return value == null ? null : type === 'json' ? JSON.parse(value) : value; },
    async put(key, value) { kvStore.set(key, value); },
  };
  globalThis.caches = { default: {
    async match(request) { return cacheStore.get(request.url)?.clone(); },
    async put(request, response) { cacheStore.set(request.url, response.clone()); },
  } };
  const vkPost = { id: 501, owner_id: -555, date: 1700000000, text: 'Новость клуба', attachments: [] };
  let vkCalls = 0;
  globalThis.fetch = async () => {
    vkCalls++;
    return new Response(JSON.stringify({ response: { items: [vkPost] } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const feedRequest = () => new Request('https://api.example/api/vk-feed', { headers: { Origin: origin } });
  const pending = [];
  const ctx = { waitUntil: promise => { pending.push(promise); } };
  try {
    const base = { ...env, VK_GROUP_ID: '555' };
    const first = await worker.fetch(feedRequest(), { ...base, VK_ACCESS_TOKEN: 'token-one', VK_FEED: kv }, ctx);
    assert.equal(first.status, 200);
    assert.equal((await first.json()).items[0].id, '501');
    await Promise.all(pending);
    assert.match(kvStore.get('vk-feed:last-good') || '', /"id":"501"/);

    cacheStore.clear();
    globalThis.fetch = async () => { vkCalls++; return new Response('VK is down', { status: 503 }); };
    const second = await worker.fetch(feedRequest(), { ...base, VK_ACCESS_TOKEN: 'token-two', VK_FEED: kv }, ctx);
    assert.equal(second.status, 200);
    const stale = await second.json();
    assert.equal(stale.stale, true);
    assert.equal(stale.items[0].id, '501');
    assert.equal(vkCalls, 2);

    const withoutCache = await worker.fetch(feedRequest(), { ...base, VK_ACCESS_TOKEN: 'token-three' }, ctx);
    assert.equal(withoutCache.status, 502);
    assert.deepEqual((await withoutCache.json()).items, []);
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.caches = originalCaches;
  }
});
