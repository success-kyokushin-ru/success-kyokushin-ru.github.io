import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('на странице всегда остаются три самые свежие публикации ВК, даже если лента временно недоступна', () => {
  const source = fs.readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(source, /const latest = \[\.\.\.items\]\.sort\(\(a, b\) => new Date\(b\.date\) - new Date\(a\.date\)\)\.slice\(0, 3\)/);
  assert.match(source, /const posts = latest\.filter\(p => p\.category === \(index \? 'tournaments' : 'news'\)\)/);
  assert.doesNotMatch(source, /items\.filter\(p => p\.category === \(index \? 'tournaments' : 'news'\)\)\.slice\(0, 6\)/);
  assert.match(source, /section\.hidden = latest\.length > 0 && !posts\.length/);
  assert.match(source, /\bloadNews\(\);/);
  assert.match(source, /const NEWS_CACHE_KEY = 'uspeh-vk-feed-v1'/);
  assert.match(source, /localStorage\.getItem\(NEWS_CACHE_KEY\)/);
  assert.match(source, /localStorage\.setItem\(NEWS_CACHE_KEY/);
  assert.match(source, /const fallback = newsItems\.length \? newsItems : readNewsCache\(\)/);
  assert.match(source, /renderNews\(fallback, 'cache'\)/);
  assert.match(source, /scheduleNewsRefresh\(Math\.min\(NEWS_REFRESH_MS, 30000/);
  assert.match(source, /window\.USPEH_REFRESH_NEWS = loadNews/);
  assert.match(source, /cache:'no-store'/);
  const integrations = fs.readFileSync(new URL('../data/integrations.js', import.meta.url), 'utf8');
  assert.match(integrations, /manualVkNews: \[/);
  assert.ok((integrations.match(/"url": "https:\/\/vk\.ru\/wall-/g) || []).length >= 3);
});
