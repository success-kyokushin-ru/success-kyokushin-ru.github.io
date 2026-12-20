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
