const VK_API = 'https://api.vk.com/method';

function postUrl(post, groupId) {
  const owner = Math.abs(Number(post.owner_id)) || groupId;
  return `https://vk.ru/wall-${owner}_${post.id}`;
}

function photoOf(post) {
  const photo = post.attachments?.find(item => item.type === 'photo')?.photo;
  const sizes = photo?.sizes || [];
  return sizes.sort((a, b) => b.width * b.height - a.width * a.height)[0]?.url || '';
}

export function normalizeVkPosts(response, groupId) {
  if (response?.error) {
    const code = Number(response.error.error_code);
    // Only expose a numeric code; VK's message may include sensitive request parameters.
    const error = new Error('VK API rejected request');
    error.vkCode = Number.isInteger(code) ? code : null;
    throw error;
  }
  const items = response?.response?.items;
  if (!Array.isArray(items)) throw new Error('Unexpected VK response');
  return items.map(post => ({
    id: String(post.id),
    date: new Date(post.date * 1000).toISOString(),
    text: String(post.text || '').slice(0, 6000),
    photo: photoOf(post),
    url: postUrl(post, groupId),
    category: /соревн|турнир|первенств|чемпионат|кубок|медал|результат|место/i.test(post.text || '') ? 'tournaments' : 'news',
  }));
}

export function createVkFeed({ token, groupId, fetchImpl = fetch, now = Date.now, ttl = 5 * 60 * 1000, retryDelay = 60 * 1000 }) {
  const cache = { data: null, expiresAt: 0, retryAt: 0 };
  let pending = null;
  const configured = Boolean(token && /^\d+$/.test(String(groupId || '')));
  async function fetchFeed() {
    const params = new URLSearchParams({ owner_id: `-${groupId}`, count: '20', filter: 'owner', access_token: token, v: '5.199' });
    const response = await fetchImpl(`${VK_API}/wall.get?${params}`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      const error = new Error('VK API HTTP error');
      error.vkHttpStatus = response.status;
      throw error;
    }
    const json = await response.json();
    const data = { configured: true, updatedAt: new Date(now()).toISOString(), items: normalizeVkPosts(json, groupId) };
    cache.data = data;
    cache.expiresAt = now() + ttl;
    cache.retryAt = 0;
    return data;
  }
  async function getFeed() {
    if (!configured) return { configured: false, updatedAt: null, items: [] };
    if (cache.data && (now() < cache.expiresAt || now() < cache.retryAt)) return cache.data;
    if (!pending) pending = fetchFeed().finally(() => { pending = null; });
    try {
      return await pending;
    } catch (error) {
      // Keep serving the last successful feed if VK is temporarily unavailable.
      if (cache.data) {
        cache.retryAt = now() + retryDelay;
        return cache.data;
      }
      throw error;
    }
  }
  return { getFeed, configured };
}
