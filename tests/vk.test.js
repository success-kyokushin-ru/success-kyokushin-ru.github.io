import test from 'node:test';
import assert from 'node:assert/strict';
import { createVkFeed, normalizeVkPosts } from '../integrations/vk.js';

const post = { id: 42, owner_id: -123, date: 1700000000, text: 'Итоги турнира', attachments: [{ type: 'photo', photo: { sizes: [{ width: 100, height: 100, url: 'small' }, { width: 800, height: 600, url: 'large' }] } }] };
test('нормализует реальные данные записи и фотографию', () => {
  const [item] = normalizeVkPosts({ response: { items: [post] } }, '123');
  assert.equal(item.url, 'https://vk.ru/wall-123_42');
  assert.equal(item.photo, 'large');
  assert.equal(item.category, 'tournaments');
});
test('кэширует успешный ответ на пять минут', async () => {
  let calls = 0, time = 0;
  const feed = createVkFeed({ token: 'secret', groupId: '123', now: () => time, fetchImpl: async () => { calls++; return { ok: true, json: async () => ({ response: { items: [post] } }) }; } });
  await feed.getFeed(); await feed.getFeed(); assert.equal(calls, 1);
  time = 300001; await feed.getFeed(); assert.equal(calls, 2);
});
test('без API-реквизитов честно сообщает о ручном режиме', async () => {
  assert.deepEqual(await createVkFeed({}).getFeed(), { configured: false, updatedAt: null, items: [] });
});
test('ошибка VK раскрывает только числовой код без текста ответа', async () => {
  const feed = createVkFeed({token:'private-token',groupId:'123',fetchImpl:async()=>({ok:true,json:async()=>({error:{error_code:5,error_msg:'private-token'}})})});
  await assert.rejects(feed.getFeed(),error=>error.vkCode===5 && !error.message.includes('private-token'));
});
test('при ошибке VK возвращает последнюю успешную ленту, а затем заменяет её новой', async () => {
  let calls = 0, time = 0, fail = false;
  const feed = createVkFeed({
    token: 'secret', groupId: '123', now: () => time, ttl: 1000, retryDelay: 5000,
    fetchImpl: async () => {
      calls++;
      if (fail) return { ok: false, status: 503 };
      return { ok: true, json: async () => ({ response: { items: [{ ...post, id: 42 + calls, text: calls === 1 ? 'Первая' : 'Новая' }] } }) };
    },
  });
  const first = await feed.getFeed();
  assert.equal(first.items[0].text, 'Первая');
  time = 1001; fail = true;
  const stale = await feed.getFeed();
  assert.equal(stale.items[0].text, 'Первая');
  assert.equal(stale.updatedAt, first.updatedAt);
  assert.equal(calls, 2);
  time = 2000;
  assert.equal((await feed.getFeed()).items[0].text, 'Первая');
  assert.equal(calls, 2, 'повторный запрос во время паузы не дёргает VK');
  time = 6002; fail = false;
  const fresh = await feed.getFeed();
  assert.equal(fresh.items[0].text, 'Новая');
  assert.equal(calls, 3);
});
test('одновременные запросы не дублируют обращение к VK', async () => {
  let calls = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  const feed = createVkFeed({
    token: 'secret', groupId: '123',
    fetchImpl: async () => { calls++; await gate; return { ok: true, json: async () => ({ response: { items: [post] } }) }; },
  });
  const pending = [feed.getFeed(), feed.getFeed(), feed.getFeed()];
  release();
  await Promise.all(pending);
  assert.equal(calls, 1);
});
