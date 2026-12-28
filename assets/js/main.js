/* Static, file://-compatible client. No framework, bundler or server required. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const config = window.USPEH_INTEGRATIONS || { apiBase:'', manualVkNews:[] };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const safeURL = value => { try { const u = new URL(value, document.baseURI); return ['https:', 'http:', 'file:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
  const api = (config.apiBase || '').replace(/\/$/, '');
  const theme = $('.theme-toggle');
  function updateTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed', dark);
    theme.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить чёрную тему');
    theme.firstElementChild.textContent = dark ? '☼' : '◐';
    $('.theme-toggle-label').textContent = dark ? 'Светлая' : 'Чёрная';
  }
  theme.addEventListener('click', () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('uspeh-theme', document.documentElement.dataset.theme); } catch {}
    updateTheme();
  });
  updateTheme();
  const menu = $('.menu-toggle'), nav = $('#navigation');
  function setMenu(open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню'); menu.innerHTML = open ? '×' : '<span></span><span></span>'; }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  function initPhotos(root = document) {
    $$('.photo img', root).forEach(img => {
      const loaded = () => { img.parentElement.classList.add('is-loaded'); const button = img.closest('.gallery-item button'); if (button) button.disabled = false; };
      img.addEventListener('load', loaded);
      img.addEventListener('error', () => img.parentElement.classList.remove('is-loaded'));
      if (img.dataset.src) img.src = img.dataset.src;
      if (img.complete && img.naturalWidth) loaded();
    });
  }
  initPhotos();

  function photo(src, label, position) { return `<div class="photo"><div class="photo-design" aria-hidden="true"><div class="photo-ring"></div><span class="photo-kanji">押忍</span></div><div class="photo-label">${escape(label)}<small>МЕСТО ДЛЯ ФОТОГРАФИИ КЛУБА</small></div>${src ? `<img data-src="${escape(safeURL(src))}" alt="${escape(label)}" loading="lazy"${position ? ` style="object-position:${escape(position)}"` : ''}>` : ''}</div>`; }
  if (window.USPEH_TRAINERS?.length) {
    const grid = document.createElement('div'); grid.className = 'coaches-grid';
    grid.innerHTML = window.USPEH_TRAINERS.map(c => `<article class="coach">${photo(c.image, `Фото тренера: ${c.name}`, c.position)}<h3>${escape(c.name)}</h3><p class="coach-rank">${escape(c.role || 'Звание уточняется')}</p><p>${escape(c.description || 'Информация о тренере будет добавлена клубом.')}</p>${c.phone ? `<a class="coach-phone" href="tel:+7${c.phone.replace(/\D/g,'').slice(-10)}">${escape(c.phone)} ↗</a>` : ''}<a class="text-link dark-link" href="#venues">Места занятий ↗</a></article>`).join('');
    $('.coach-pending').replaceWith(grid); initPhotos(grid);
  }

  const dialog = $('.lightbox');
  dialog.innerHTML = '<button class="lightbox-close" autofocus aria-label="Закрыть фотографию">×</button><div class="lightbox-content"><img alt=""><div><button data-step="-1" aria-label="Предыдущая фотография">←</button><p></p><button data-step="1" aria-label="Следующая фотография">→</button></div></div>';
  let activePhoto = 0, opener;
  const gallery = $$('.gallery-item button');
  function showPhoto(index) {
    activePhoto = index; const img = $('.photo img', gallery[index]);
    $('.lightbox-content img').src = img.src; $('.lightbox-content img').alt = img.alt;
    $('.lightbox-content p').textContent = gallery[index].closest('figure').querySelector('figcaption').lastElementChild.textContent;
  }
  function movePhoto(step) { const available = gallery.map((b, i) => !b.disabled ? i : -1).filter(i => i >= 0); if (available.length) showPhoto(available[(available.indexOf(activePhoto) + step + available.length) % available.length]); }
  gallery.forEach((b, i) => b.addEventListener('click', () => { opener = b; showPhoto(i); dialog.showModal(); }));
  $('.lightbox-close').addEventListener('click', () => dialog.close());
  $$('[data-step]', dialog).forEach(b => b.addEventListener('click', () => movePhoto(Number(b.dataset.step))));
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('keydown', e => { if (e.key === 'ArrowRight') movePhoto(1); if (e.key === 'ArrowLeft') movePhoto(-1); });

  const NEWS_CACHE_KEY = 'uspeh-vk-feed-v1';
  const NEWS_REFRESH_MS = 5 * 60 * 1000;
  const NEWS_LAST_GOOD_LIMIT = 20;
  const newsNote = {
    live: 'Публикации сообщества клуба ВКонтакте. Обновление каждые 5 минут.',
    cache: 'Показаны последние загруженные публикации сообщества. Обновление продолжится автоматически.',
    manual: 'Актуальные публикации — в сообществе клуба ВКонтакте.',
    unavailable: 'Лента временно недоступна. Актуальные публикации — в сообществе клуба ВКонтакте.',
  };
  let newsItems = [], newsTimer = 0, newsLoading = false, newsFailures = 0, newsLastAttempt = 0;

  function normalizeNews(items) {
    if (!Array.isArray(items)) return [];
    return items.flatMap(item => {
      if (!item || typeof item !== 'object') return [];
      const date = new Date(item.date);
      const url = safeURL(item.url);
      if (Number.isNaN(date.getTime()) || !url) return [];
      return [{
        id: String(item.id ?? ''),
        category: item.category === 'tournaments' ? 'tournaments' : 'news',
        title: String(item.title || ''),
        text: String(item.text || ''),
        date: date.toISOString(),
        url,
        photo: safeURL(item.photo || ''),
      }];
    });
  }

  function readNewsCache() {
    try {
      const saved = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY) || 'null');
      return normalizeNews(saved?.items);
    } catch { return []; }
  }
  function writeNewsCache(items) {
    try {
      localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), items: normalizeNews(items).slice(0, NEWS_LAST_GOOD_LIMIT) }));
    } catch {}
  }

  function renderNews(items, mode = 'live') {
    const note = $('.vk-note');
    if (note) note.textContent = newsNote[mode] || newsNote.unavailable;
    const latest = [...items].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    $$('.vk-category').forEach((section, index) => {
      const posts = latest.filter(p => p.category === (index ? 'tournaments' : 'news'));
      section.hidden = latest.length > 0 && !posts.length;
      $('.vk-empty', section)?.remove();
      $('.vk-grid', section).innerHTML = posts.map(p => `<article class="vk-card"><a href="${escape(safeURL(p.url))}" target="_blank" rel="noopener noreferrer"><div class="vk-image">${p.photo ? `<img src="${escape(safeURL(p.photo))}" alt="Фотография публикации" loading="lazy">` : '<span>Публикация клуба<small>ВКОНТАКТЕ / УСПЕХ</small></span>'}</div><time datetime="${escape(p.date)}">${escape(new Date(p.date).toLocaleDateString('ru-RU'))}</time>${p.title ? `<h4>${escape(p.title)}</h4>` : ''}<p>${escape(p.text)}</p><span class="text-link dark-link">Оригинал публикации ↗</span></a></article>`).join('');
      if (!posts.length && !section.hidden) { const empty = document.createElement('p'); empty.className = 'vk-empty'; empty.textContent = 'Публикации пока недоступны. Все новости можно посмотреть в сообществе ВКонтакте.'; section.append(empty); }
    });
    $$('.vk-image img').forEach(img => img.addEventListener('error', () => {
      const box = img.parentElement;
      if (!box) return;
      img.remove();
      if (box.childNodes.length) return;
      const fallback = document.createElement('span');
      fallback.textContent = 'Публикация клуба';
      const small = document.createElement('small');
      small.textContent = 'ВКОНТАКТЕ / УСПЕХ';
      fallback.append(small);
      box.append(fallback);
    }, { once:true }));
    registerReveals(); window.ScrollTrigger?.refresh();
  }

  function scheduleNewsRefresh(delay) {
    clearTimeout(newsTimer);
    newsTimer = setTimeout(() => {
      if (document.hidden) { scheduleNewsRefresh(60000); return; }
      loadNews();
    }, delay);
  }

  async function loadNews() {
    if (!api || newsLoading) return;
    newsLoading = true; newsLastAttempt = Date.now(); clearTimeout(newsTimer);
    try {
      const response = await fetch(`${api}/api/vk-feed`, { credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(15000) });
      let data = null;
      try { data = await response.json(); } catch {}
      const items = data?.configured === true ? normalizeNews(data.items) : [];
      if (!response.ok || !items.length) throw new Error('Feed unavailable');
      newsItems = items;
      newsFailures = 0;
      writeNewsCache(items);
      renderNews(items, 'live');
      scheduleNewsRefresh(NEWS_REFRESH_MS);
    } catch {
      newsFailures++;
      const fallback = newsItems.length ? newsItems : readNewsCache();
      const manual = normalizeNews(config.manualVkNews);
      if (fallback.length) {
        newsItems = fallback;
        renderNews(fallback, 'cache');
      } else if (manual.length) {
        newsItems = manual;
        renderNews(manual, 'manual');
      } else {
        renderNews([], 'unavailable');
      }
      scheduleNewsRefresh(Math.min(NEWS_REFRESH_MS, 30000 * 2 ** Math.min(newsFailures - 1, 4)));
    } finally { newsLoading = false; }
  }

  // Real authored GIF frames, advanced only by scroll. No autoplay or drift.
  const illustration = $('.sisyphus-gif');
  const frames = window.USPEH_SISYPHUS;
  const frameURL = index => `${frames.path}${String(index).padStart(3, '0')}.webp`;
  let frameIndex = -1;
  function drawFrame(progress) {
    if (reduced.matches) return;
    const index = Math.min(frames.count - 1, Math.floor(progress * frames.count));
    if (index !== frameIndex) { frameIndex = index; illustration.src = frameURL(index); }
  }
  for (let i = 0; i < frames.count; i++) { const image = new Image(); image.src = frameURL(i); }
  function updateMotion() {
    if (reduced.matches) illustration.src = frameURL(0);
    else illustration.src = frameURL(Math.max(0, frameIndex));
  }
  reduced.addEventListener('change', updateMotion); updateMotion();

  let registerRevealsImpl = () => {};
  function registerReveals() { registerRevealsImpl(); }
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // Keep progress current even when browsers throttle GSAP's animation ticker
    // (background/embedded previews and low-power modes). Native scroll stays free.
    window.addEventListener('scroll', () => ScrollTrigger.update(), { passive:true });
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const seen = new WeakSet();
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        gsap.from(entry.target, { autoAlpha:0, y:22, duration:.55, clearProps:'opacity,visibility,transform' });
      }), { threshold:.08 });
       registerRevealsImpl = () => $$('main h2,.principles article,.group,.coach,.coach-pending,.venue-card,.venue-place-heading,.leadership-card,.cover-photo,.schedule-card,.gallery-item,.vk-card,.karate-step,.contacts-details').forEach(el => { if (!seen.has(el)) { seen.add(el); observer.observe(el); } });
      registerReveals();
      // Complete the push within the first short scroll, while the hero is
      // still visible, rather than stretching nine frames over its full height.
      ScrollTrigger.create({ trigger:$('#top'), start:'top top', end:'+=180', onUpdate:self => drawFrame(self.progress), onRefresh:self => drawFrame(self.progress) });
      return () => { observer.disconnect(); registerRevealsImpl = () => {}; };
    });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
  window.USPEH_REFRESH_NEWS = loadNews;
  const initialNews = readNewsCache();
  if (initialNews.length) { newsItems = initialNews; renderNews(initialNews, 'cache'); }
  else {
    const manualNews = normalizeNews(config.manualVkNews);
    if (manualNews.length) { newsItems = manualNews; renderNews(manualNews, 'manual'); }
  }
  if (api) {
    loadNews();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !newsLoading && Date.now() - newsLastAttempt > 60000) loadNews(); });
    window.addEventListener('online', () => { if (!newsLoading) loadNews(); });
  }
  const copyright = $('.footer-bottom span'); copyright.textContent = `© ${new Date().getFullYear()} Спортивный клуб «Успех»`;
})();
