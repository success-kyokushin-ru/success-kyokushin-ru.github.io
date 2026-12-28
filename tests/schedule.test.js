import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context = { window:{} };
vm.runInNewContext(fs.readFileSync(new URL('../data/schedule.js', import.meta.url), 'utf8'), context);
const { schedules } = context.window.USPEH_SCHEDULE;
test('пять редактируемых блоков расписания без категорий', () => {
  assert.equal(schedules.length, 5);
  assert.equal(new Set(schedules.map(g => g.id)).size, 5);
  for (const group of schedules) { assert.equal(group.category, undefined); assert.equal(group.sessions.length, 0); }
});
test('фильтров вымышленных категорий нет в странице', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /schedule-filters|Профессиональная подготовка|Любители/);
  assert.match(html, /2 000 ₽/); assert.doesNotMatch(html, /2 750 ₽/); assert.doesNotMatch(html, /class="club-pricing"/);
  assert.doesNotMatch(html, /id="membership"|membership-card|membership-note/);
  assert.match(html, /Абонемент на месяц — <strong>2 000 ₽ за 12 занятий<\/strong>/);
  const css = fs.readFileSync(new URL('../assets/css/input.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.membership-/);
  assert.ok(!fs.readFileSync(new URL('../assets/css/styles.css', import.meta.url), 'utf8').includes('membership-'));
  assert.ok(schedules.every(group => group.name === 'Группа 1'));
});
