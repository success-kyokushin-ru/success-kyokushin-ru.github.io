import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('карта и её внешнее API полностью удалены',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const files=fs.readdirSync(new URL('../assets/js',import.meta.url));
  const css=fs.readFileSync(new URL('../assets/css/styles.css',import.meta.url),'utf8');
  assert.doesNotMatch(html,/yandex|venue-map|data\/map/i);
  assert.ok(!files.includes('venue-map.js'));
  assert.ok(!fs.existsSync(new URL('../data/map.js',import.meta.url)));
  assert.doesNotMatch(css,/venue-map|venue-finder|venue-panel|venue-balloon/);
});

test('поиск залов остаётся статическим и без внешних API',()=>{
  const js=fs.readFileSync(new URL('../assets/js/venue-search.js',import.meta.url),'utf8');
  assert.match(js,/USPEH_VENUES/);
  assert.match(js,/venue-search-results/);
  assert.match(js,/tel:/);
  assert.doesNotMatch(js,/ymaps|api-maps\.yandex/i);
});
