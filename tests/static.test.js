import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('статическая страница не использует фреймворки или абсолютные локальные пути', () => {
  assert.doesNotMatch(html, /(?:src|href)=["']\/(?!\/)|localhost|\/src\/|type="module"|react-dom|vite/i);
  for (const id of ['top','about','groups','coaches','schedule','warrior','gallery','news','karate','faq','signup','contacts']) assert.ok(html.includes(`id="${id}"`));
  assert.equal((html.match(/class="warrior-card /g) || []).length, 5);
});
test('все подключённые скрипты, стили, GIF и иконки локальные и существуют', () => {
  for (const [, path] of html.matchAll(/\s(?:src|href)="((?:assets|data)\/[^"#]+)"/g)) assert.ok(fs.existsSync(new URL('../' + decodeURIComponent(path), import.meta.url)), path);
});
test('production CSS скомпилирован, Tailwind включён', () => {
  const css = fs.readFileSync(new URL('../assets/css/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /@tailwind|fonts.googleapis/);
  assert.ok(css.includes('.flex-nowrap')); assert.ok(css.includes('.warrior-stage'));
});
test('Сизиф использует локальные статичные кадры, а не autoplay GIF', () => {
  assert.match(html, /class="sisyphus-gif"[^>]+src="assets\/gifs\/sisyphus-frames\/000.webp"/);
  const frames = fs.readdirSync(new URL('../assets/gifs/sisyphus-frames/', import.meta.url));
  assert.equal(frames.filter(f => f.endsWith('.webp')).length, 9);
  const gallery = html.slice(html.indexOf('id="gallery"'), html.indexOf('id="news"'));
  assert.doesNotMatch(gallery, /sizif|sisyphus/);
});
