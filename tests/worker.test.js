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
