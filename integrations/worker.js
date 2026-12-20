// Optional Cloudflare Worker. NOT part of the static frontend.
// Set secrets in Cloudflare, never in the GitHub Pages repository.
import { validateApplication, applicationText } from './validation.js';
import { createVkFeed } from './vk.js';

let feed, feedKey;
export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    const allowed = env.ALLOWED_ORIGIN; // e.g. https://username.github.io (no repository path)
    const headers = { 'Content-Type':'application/json; charset=utf-8', 'Vary':'Origin' };
    if (origin && allowed && origin === allowed) headers['Access-Control-Allow-Origin'] = allowed;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers});
    if (!allowed || (origin && origin !== allowed)) return json({ message:'Недопустимый источник запроса.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status:204, headers });
    const path = new URL(request.url).pathname;
    const telegram = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
    if (request.method === 'GET' && path === '/api/config') return json({ delivery:telegram ? 'telegram' : 'sms' });
    if (request.method === 'POST' && path === '/api/visitors') {
      if (origin !== allowed) return json({ message:'Недопустимый источник запроса.' }, 403);
      if (!env.VISITORS_DB) return json({ message:'Счётчик пока не подключён.' }, 503);
      if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ message:'Ожидается JSON.' }, 415);
      if (Number(request.headers.get('Content-Length')) > 200) return json({ message:'Слишком большой запрос.' }, 413);
      let body;
      try { body = await request.text(); if (body.length > 200) return json({ message:'Слишком большой запрос.' }, 413); body = JSON.parse(body); }
      catch { return json({ message:'Некорректный JSON.' }, 400); }
      if (!body || typeof body.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id)) return json({ message:'Некорректный идентификатор.' }, 400);
      try {
        await env.VISITORS_DB.prepare('INSERT OR IGNORE INTO visitors (id) VALUES (?)').bind(body.id).run();
        const result = await env.VISITORS_DB.prepare('SELECT COUNT(*) AS total FROM visitors').first();
        return json({ total:result.total });
      } catch { return json({ message:'Счётчик временно недоступен.' }, 503); }
    }
    if (request.method === 'GET' && path === '/api/vk-feed') {
      try {
        const key = `${env.VK_GROUP_ID}:${env.VK_ACCESS_TOKEN}`;
        if (!feed || feedKey !== key) { feed = createVkFeed({ token:env.VK_ACCESS_TOKEN, groupId:env.VK_GROUP_ID }); feedKey = key; }
        const cacheKey = new Request(new URL('/cached-vk-feed', request.url));
        const cached = await caches.default.match(cacheKey);
        if (cached) return json(await cached.json());
        const data = await feed.getFeed();
        if (data.configured) ctx.waitUntil(caches.default.put(cacheKey, new Response(JSON.stringify(data), { headers:{ 'Cache-Control':'public, max-age=300' } })));
        return json(data);
      } catch (error) {
        // Safe diagnostics only: never return VK error text or the request URL (contains the token).
        return json({ configured:true, items:[], message:'VK API временно недоступен.',
          ...(Number.isInteger(error.vkCode) ? { vkErrorCode:error.vkCode } : {}),
          ...(Number.isInteger(error.vkHttpStatus) ? { vkHttpStatus:error.vkHttpStatus } : {}),
        }, 502);
      }
    }
    if (request.method === 'POST' && path === '/api/applications') {
      if (!telegram) return json({ message:'Telegram не подключён. Свяжитесь с клубом по телефону.' }, 503);
      // Required platform rate limiter. No misleading in-memory-only protection.
      if (!env.APPLICATION_LIMITER) return json({ message:'Отправка не настроена: отсутствует ограничение частоты. Позвоните в клуб.' }, 503);
      const { success } = await env.APPLICATION_LIMITER.limit({ key:request.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!success) return json({ message:'Слишком много заявок. Попробуйте позже или позвоните.' }, 429);
      if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ message:'Ожидается JSON.' }, 415);
      let raw = '', size = 0;
      const reader = request.body?.getReader();
      if (!reader) return json({ message:'Пустая заявка.' }, 400);
      const decoder = new TextDecoder();
      while (true) { const {done, value} = await reader.read(); if (done) break; size += value.byteLength; if (size > 12000) { await reader.cancel(); return json({ message:'Слишком большая заявка.' }, 413); } raw += decoder.decode(value, {stream:true}); }
      raw += decoder.decode();
      let data; try { data = JSON.parse(raw); } catch { return json({ message:'Некорректный JSON.' }, 400); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ message:'Некорректная заявка.' }, 400);
      const { errors, value } = validateApplication(data);
      if (Object.keys(errors).length) return json({ errors, message:'Проверьте поля формы.' }, 400);
      try {
        const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ chat_id:env.TELEGRAM_CHAT_ID, text:applicationText(value) }), signal:AbortSignal.timeout(12000) });
        const result = await r.json();
        if (!r.ok || !result.ok) throw new Error('Delivery failed');
        return json({ ok:true });
      } catch { return json({ message:'Не удалось доставить заявку. Позвоните в клуб.' }, 502); }
    }
    return json({ message:'Неизвестный запрос.' }, 404);
  },
};
