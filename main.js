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
  const schedule = window.USPEH_SCHEDULE;
  function renderSchedule() {
    $('#schedule-results').innerHTML = schedule.schedules.map(g => `<article class="schedule-card"><header><div><h3>${escape(g.name)}</h3>${g.age ? `<p>${escape(g.age)}</p>` : ''}</div></header><div class="schedule-times">${g.place || g.trainer ? `<div class="schedule-meta"><span>${escape(g.place || 'Место уточняется')}</span><strong>${escape(g.trainer || 'Тренер уточняется')}</strong></div>` : ''}${g.sessions.length ? g.sessions.map(s => `<div><span>${escape(s.days?.join(', ') || 'Дни уточняются')}</span><strong>${escape(s.start && s.end ? `${s.start}–${s.end}` : 'Время уточняется')}</strong></div>`).join('') : '<div class="schedule-pending"><span>Расписание скоро</span><strong>— : —</strong></div>'}</div><a href="#signup">Записаться <span aria-hidden="true">↗</span></a></article>`).join('');
    registerReveals();
    window.ScrollTrigger?.refresh();
  }

  function photo(src, label) { return `<div class="photo"><div class="photo-design" aria-hidden="true"><div class="photo-ring"></div><span class="photo-kanji">押忍</span></div><div class="photo-label">${escape(label)}<small>МЕСТО ДЛЯ ФОТОГРАФИИ КЛУБА</small></div>${src ? `<img data-src="${escape(safeURL(src))}" alt="${escape(label)}" loading="lazy">` : ''}</div>`; }
  if (window.USPEH_TRAINERS?.length) {
    const grid = document.createElement('div'); grid.className = 'coaches-grid';
    grid.innerHTML = window.USPEH_TRAINERS.map(c => `<article class="coach">${photo(c.image, `Фото тренера: ${c.name}`)}<h3>${escape(c.name)}</h3><p class="coach-rank">${escape(c.role || 'Звание уточняется')}</p><p>${escape(c.description || 'Информация о тренере будет добавлена клубом.')}</p>${c.phone ? `<a class="coach-phone" href="tel:+7${c.phone.replace(/\D/g,'').slice(-10)}">${escape(c.phone)} ↗</a>` : ''}<a class="text-link dark-link" href="#venues">Места занятий ↗</a></article>`).join('');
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

  const form = $('.signup-form'), status = $('.form-status'), sms = $('.sms-button');
  let delivery = 'sms';
  const note = $('.delivery-note');
  const privacy = $('.privacy-button');
  const privacyText = document.createElement('p'); privacyText.className = 'privacy-info'; privacyText.hidden = true;
  privacyText.textContent = 'Данные нужны только для обсуждения пробной тренировки. В режиме SMS они остаются в браузере до отправки вами сообщения. При подключённом внешнем API данные передаются через него в закрытый чат клуба. Не указывайте сведения о здоровье. Для уточнения обработки и удаления сообщения свяжитесь с клубом по указанному телефону.';
  privacy.after(privacyText); privacy.setAttribute('aria-expanded', 'false');
  privacy.addEventListener('click', () => { privacyText.hidden = !privacyText.hidden; privacy.setAttribute('aria-expanded', !privacyText.hidden); });
  async function jsonFetch(url, options = {}) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000), credentials: 'omit' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Сервис временно недоступен. Свяжитесь с клубом по телефону.');
    return data;
  }
  if (api) jsonFetch(`${api}/api/config`).then(data => {
    delivery = data.delivery === 'telegram' ? 'telegram' : 'sms';
    if (delivery === 'telegram') note.textContent = 'Заявка будет отправлена через защищённый внешний API в Telegram клуба.';
  }).catch(() => { note.textContent = 'Внешняя отправка недоступна. Форма подготовит текст SMS для самостоятельной отправки.'; });
  form.addEventListener('input', () => { sms.hidden = true; status.textContent = ''; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    $$('.error', form).forEach(el => el.remove());
    $$('[aria-invalid]', form).forEach(el => { el.setAttribute('aria-invalid', 'false'); el.removeAttribute('aria-describedby'); el.closest('.field')?.classList.remove('has-error'); });
    const values = Object.fromEntries(new FormData(form)); values.consent = form.elements.consent.checked;
    const { errors, value } = window.USPEH_VALIDATION.validateApplication(values);
    for (const [name, text] of Object.entries(errors)) {
      const input = form.elements[name], error = document.createElement('small'); error.className = 'error'; error.id = `${name}-error`; error.textContent = text;
      input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', error.id);
      input.closest('label').append(error); input.closest('.field')?.classList.add('has-error');
    }
    if (Object.keys(errors).length) { form.elements[Object.keys(errors)[0]].focus(); return; }
    if (delivery !== 'telegram') {
      sms.href = `sms:+79189843572${/iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(window.USPEH_VALIDATION.applicationText(value))}`;
      sms.hidden = false; status.textContent = 'Текст заявки готов. Нажмите «Открыть SMS и отправить» и отправьте сообщение в приложении телефона. До этого заявка не отправлена.'; return;
    }
    const submit = $('.form-submit'); submit.disabled = true; status.textContent = 'Отправляем…';
    try {
      const result = await jsonFetch(`${api}/api/applications`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(values) });
      if (result.ok !== true) throw new Error('Сервис не подтвердил доставку. Свяжитесь с клубом.');
      form.reset(); status.textContent = 'Заявка доставлена в Telegram клуба. Дождитесь подтверждения времени тренировки.';
    } catch (error) { status.textContent = error.message; }
    finally { submit.disabled = false; }
  });

  function renderNews(items, live) {
    $('.vk-note').textContent = live ? 'Публикации сообщества клуба ВКонтакте. Обновление каждые 5 минут.' : 'Автоматическая лента пока недоступна. Актуальные публикации — в сообществе клуба ВКонтакте.';
    const latest = [...items].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    $$('.vk-category').forEach((section, index) => {
      const posts = latest.filter(p => p.category === (index ? 'tournaments' : 'news'));
      section.hidden = live && latest.length > 0 && !posts.length;
      $('.vk-empty', section)?.remove();
      $('.vk-grid', section).innerHTML = posts.map(p => `<article class="vk-card"><a href="${escape(safeURL(p.url))}" target="_blank" rel="noopener noreferrer"><div class="vk-image">${p.photo ? `<img src="${escape(safeURL(p.photo))}" alt="Фотография публикации" loading="lazy">` : '<span>Публикация клуба<small>ВКОНТАКТЕ / УСПЕХ</small></span>'}</div><time datetime="${escape(p.date)}">${escape(new Date(p.date).toLocaleDateString('ru-RU'))}</time>${p.title ? `<h4>${escape(p.title)}</h4>` : ''}<p>${escape(p.text)}</p><span class="text-link dark-link">Оригинал публикации ↗</span></a></article>`).join('');
      if (!posts.length && !section.hidden) { const empty = document.createElement('p'); empty.className = 'vk-empty'; empty.textContent = 'Публикации пока недоступны. Все новости можно посмотреть в сообществе ВКонтакте.'; section.append(empty); }
    });
    registerReveals(); window.ScrollTrigger?.refresh();
  }
  async function loadNews() {
    if (!api) { renderNews(config.manualVkNews, false); return; }
    try { const data = await jsonFetch(`${api}/api/vk-feed`); renderNews(data.configured && Array.isArray(data.items) ? data.items : config.manualVkNews, data.configured === true); }
    catch { renderNews(config.manualVkNews, false); }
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
  const warriorStage = $('.warrior-stage');
  function updateWarriorNavigation() {
    const pinned = warriorStage.classList.contains('is-pinned');
    $('.warrior-navigation').hidden = pinned;
    if (!pinned) {
      $('[data-warrior-step="-1"]').disabled = warriorStage.scrollLeft <= 1;
      $('[data-warrior-step="1"]').disabled = warriorStage.scrollLeft >= warriorStage.scrollWidth - warriorStage.clientWidth - 1;
    }
  }
  $$('[data-warrior-step]').forEach(button => button.addEventListener('click', () => {
    const card = $('.warrior-card');
    const gap = parseFloat(getComputedStyle($('.warrior-grid')).gap) || 0;
    warriorStage.scrollBy({ left:(card.offsetWidth + gap) * Number(button.dataset.warriorStep), behavior:reduced.matches ? 'instant' : 'smooth' });
  }));
  warriorStage.addEventListener('scroll', updateWarriorNavigation, { passive:true });
  window.addEventListener('resize', updateWarriorNavigation);
  updateWarriorNavigation();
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
        gsap.from(entry.target, { autoAlpha:0, y:entry.target.matches('.warrior-card') ? 0 : 22, duration:.55, clearProps:'opacity,visibility,transform' });
        if (entry.target.matches('.warrior-card')) gsap.from($$('.warrior-number,.warrior-kicker,h3,.warrior-photo', entry.target), { opacity:0, y:10, duration:.45, stagger:.06, clearProps:'opacity,transform' });
      }), { threshold:.08 });
      registerRevealsImpl = () => $$('main h2,.principles article,.group,.coach,.coach-pending,.venue-card,.venue-place-heading,.leadership-card,.cover-photo,.schedule-card,.gallery-item,.vk-card,.warrior-card,.karate-step,.signup-copy,.signup-form,.contacts-details').forEach(el => { if (!seen.has(el)) { seen.add(el); observer.observe(el); } });
      registerReveals();
      // Complete the push within the first short scroll, while the hero is
      // still visible, rather than stretching nine frames over its full height.
      ScrollTrigger.create({ trigger:$('#top'), start:'top top', end:'+=180', onUpdate:self => drawFrame(self.progress), onRefresh:self => drawFrame(self.progress) });
      return () => { observer.disconnect(); registerRevealsImpl = () => {}; };
    });
    media.add('(min-width: 768px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)', () => {
      const stage = $('.warrior-stage'), track = $('.warrior-grid');
      const distance = () => Math.max(0, track.scrollWidth - stage.clientWidth);
      stage.scrollLeft = 0; stage.classList.add('is-pinned');
      updateWarriorNavigation();
      const tween = gsap.to(track, { x:() => -distance(), ease:'none', scrollTrigger:{ trigger:stage, start:() => `top ${Math.max(32,(innerHeight-stage.offsetHeight)/2)}px`, end:() => `+=${distance()}`, pin:true, pinSpacing:true, scrub:true, anticipatePin:1, invalidateOnRefresh:true } });
      const focus = e => { const card = e.target.closest('.warrior-card'); if (!card) return; const b = card.getBoundingClientRect(), v = stage.getBoundingClientRect(); if (b.left >= v.left-1 && b.right <= v.right+1) return; window.scrollTo({ top:tween.scrollTrigger.start + Math.min(distance(),card.offsetLeft-track.offsetLeft), behavior:'instant' }); };
      stage.addEventListener('focusin', focus);
      return () => { stage.removeEventListener('focusin', focus); stage.classList.remove('is-pinned'); stage.scrollLeft = 0; updateWarriorNavigation(); };
    });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
  if (schedule?.schedules) renderSchedule();
  loadNews();
  if (api) setInterval(() => { if (!document.hidden) loadNews(); }, 300000);
  const copyright = $('.footer-bottom span'); copyright.textContent = `© ${new Date().getFullYear()} Спортивный клуб «Успех»`;
})();
