import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('статическая страница не использует фреймворки или абсолютные локальные пути', () => {
  assert.doesNotMatch(html, /(?:src|href)=["']\/(?!\/)|localhost|\/src\/|type="module"|react-dom|vite/i);
  for (const id of ['top','about','groups','coaches','warrior','gallery','news','karate','faq','contacts']) assert.ok(html.includes(`id="${id}"`));
  assert.equal((html.match(/class="warrior-card /g) || []).length, 5);
});
test('блок заявки удалён, пробная тренировка ведёт к залам, в заголовке только название спорта', () => {
  assert.doesNotMatch(html, /id="signup"|href="#signup"|class="signup-form"/);
  assert.match(html, /<span>08<\/span> КОНТАКТЫ/);
  const hero = html.slice(html.indexOf('id="top"'), html.indexOf('id="about"'));
  assert.match(hero, /href="#venues">На пробную тренировку/);
  assert.match(html, /href="#venues" class="header-cta">На тренировку/);
  assert.match(hero, /КРАСНОДАРСКИЙ КРАЙ/);
  assert.match(hero, /<h1>КИОКУШИНКАЙ<br>КАРАТЕ<span class="heading-period">\.<\/span><\/h1>/);
  assert.doesNotMatch(hero, /В КРАСНОДАРСКОМ КРАЕ/);
  assert.doesNotMatch(hero, /КРОПОТКИН/);
});
test('футер содержит навигацию и рабочие способы связи', () => {
  const footer = html.slice(html.indexOf('<footer class="footer">'));
  for (const anchor of ['#about','#venues','#news','#top']) assert.ok(footer.includes(`href="${anchor}"`));
  assert.match(footer, /href="tel:\+79189843572"/);
  assert.match(footer, /href="https:\/\/vk\.ru\/clubshinkropotkin"/);
});
test('три карточки Федерации оформлены в разделе о клубе, не перекрывая руководство', () => {
  const section = html.slice(html.indexOf('<section id="about"'), html.indexOf('<section id="groups"'));
  assert.equal((section.match(/class="federation-anniversary"/g) || []).length, 3);
  assert.match(section, /class="federation-stats"/);
  const leadership = html.slice(html.indexOf('<section id="leadership"'), html.indexOf('<section id="warrior"'));
  assert.doesNotMatch(leadership, /federation-anniversary/);
  assert.match(section, /<strong>23<\/strong><span>ГОДА<\/span>/);
  assert.match(section, /<strong>22<\/strong><span>ЗАЛА<\/span>/);
  assert.match(section, /<strong>12<\/strong><span>ТРЕНЕРОВ<\/span>/);
  assert.match(section, /НАШЕЙ ФЕДЕРАЦИИ/);
  const css = fs.readFileSync(new URL('../assets/css/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.federation-anniversary\{/);
  assert.match(css, /\.federation-stats\{/);
});
test('расписание убрано с главной, счётчик не показывает выдуманное число', () => {
  assert.doesNotMatch(html, /id="schedule"|href="#schedule"|data\/schedule\.js/);
  assert.match(html, /id="visitor-count">Нет данных/);
  const script = fs.readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /renderSchedule|schedule-results/);
});
test('скрипт не ожидает удалённую форму, а CSS содержит новую сетку футера', () => {
  const script = fs.readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../assets/css/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /\.privacy-button|\.signup-form/);
  assert.match(script, /const latest = \[\.\.\.items\]/);
  assert.match(css, /\.footer \.footer-main\{display:grid/);
});
test('страница сохраняет ленту и сетку футера при старых опубликованных ресурсах', () => {
  assert.match(html, /document\.addEventListener\('DOMContentLoaded', \(\) => \{/);
  assert.match(html, /const latest = \[\.\.\.data\.items\]\.sort\([\s\S]*?\.slice\(0,3\)/);
  assert.match(html, /\.footer \.footer-main\{display:grid/);
});
test('первые пять карточек тренеров идут в согласованном порядке с подтверждёнными контактами', () => {
  const data = fs.readFileSync(new URL('../data/trainers.js', import.meta.url), 'utf8');
  const names = [...data.matchAll(/name:'([^']+)'/g)].map(match => match[1]);
  assert.deepEqual(names.slice(0, 5), [
    'Капенский Денис Владимирович', 'Меробян Арсен', 'Петросян Арман', 'Караваев Виталий', 'Мамои Саманд Айвазович',
  ]);
  for (const name of names.slice(0, 5)) assert.match(data, new RegExp(`name:'${name}'.*phone:'`));
});
test('первые пять карточек тренеров используют загруженные фотографии', () => {
  const data = fs.readFileSync(new URL('../data/trainers.js', import.meta.url), 'utf8');
  for (const file of ['Капенский Денис1.jpg', 'Меробян Арсен.jpg', 'Петросян Арман.jpg', 'Караваев Виталий.jpg', 'Мамои Саманд.jpg']) {
    assert.match(data, new RegExp(`assets/images/${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    assert.ok(fs.existsSync(new URL(`../assets/images/${file}`, import.meta.url)), file);
  }
});
test('фотография Мамои Джамала привязана к его карточке', () => {
  const data = fs.readFileSync(new URL('../data/trainers.js', import.meta.url), 'utf8');
  assert.match(data, /name:'Мамои Джамал'[^\n]+image:'assets\/images\/джамал\.png'/);
  assert.ok(fs.existsSync(new URL('../assets/images/джамал.png', import.meta.url)));
});
test('страница подставляет опубликованные портреты даже со старыми файлами данных', () => {
  assert.match(html, /'mamoi-jamal':'джамал\.png'/);
  assert.match(html, /leaderPhoto\.append\(img\)/);
  assert.match(html, /photo\.append\(img\)/);
});
test('фотографии клуба стоят в галерее и обложке, ролик показывается только из предоставленного файла', () => {
  const gallery = html.slice(html.indexOf('id="gallery"'), html.indexOf('id="news"'));
  for (const file of ['training.jpg', 'tatami.jpg', 'team.jpg', 'preparation.jpg']) {
    assert.ok(gallery.includes(`src="assets/images/${file}"`), file);
    assert.ok(fs.existsSync(new URL(`../assets/images/${file}`, import.meta.url)), file);
  }
  assert.doesNotMatch(gallery, /data-photo-slot="assets\/images\/(?:training|tatami|team|preparation)\.webp"/);
  assert.doesNotMatch(gallery, /Фотографии скоро появятся/);
  assert.match(gallery, /class="gallery-footnote">[^<]*клуба «Успех»/);
  for (const file of ['assets/images/dojo-training-poster.jpg', 'assets/images/cover-self-work.jpg', 'assets/images/cover-together.jpg', 'assets/video/dojo-training.mp4']) {
    assert.ok(fs.existsSync(new URL('../' + file, import.meta.url)), file);
  }
  const venues = fs.readFileSync(new URL('../data/venues.js', import.meta.url), 'utf8');
  for (const source of [venues, html]) assert.match(source, /image:'assets\/images\/dojo-training-poster\.jpg', video:'assets\/video\/dojo-training\.mp4'/);
  const locations = fs.readFileSync(new URL('../assets/js/locations.js', import.meta.url), 'utf8');
  assert.match(locations, /prefers-reduced-motion: reduce/);
  assert.match(locations, /playsinline/);
  const css = fs.readFileSync(new URL('../assets/css/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.cover-video\{/);
  assert.match(css, /\.cover-video\.is-playing\{/);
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
