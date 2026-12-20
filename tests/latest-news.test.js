import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('на странице выводятся три самые свежие публикации ВК суммарно', () => {
  const source = fs.readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(source, /const latest = \[\.\.\.items\]\.sort\(\(a, b\) => new Date\(b\.date\) - new Date\(a\.date\)\)\.slice\(0, 3\)/);
  assert.match(source, /const posts = latest\.filter\(p => p\.category === \(index \? 'tournaments' : 'news'\)\)/);
  assert.doesNotMatch(source, /items\.filter\(p => p\.category === \(index \? 'tournaments' : 'news'\)\)\.slice\(0, 6\)/);
  assert.match(source, /section\.hidden = live && latest\.length > 0 && !posts\.length/);
  assert.match(source, /\bloadNews\(\);/);
});
