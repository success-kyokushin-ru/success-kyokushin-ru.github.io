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
