/* Compact hall search. Static data only: no map, API or geocoding. */
(() => {
  'use strict';
  const root = document.querySelector('#venues-content');
  const data = window.USPEH_VENUES || [];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tel = phone => `tel:+7${String(phone).replace(/\D/g, '').slice(-10)}`;
  const norm = value => String(value ?? '').toLocaleLowerCase('ru').replace(/ё/g, 'е');
  const records = data.flatMap((place, placeIndex) => place.groups.flatMap((group, groupIndex) => {
    const locations = group.locations.length ? group.locations : ['Место занятий уточните у тренера'];
    return locations.map((location, locationIndex) => ({
      id:`venue-${placeIndex}-${groupIndex}-${locationIndex}`, place:place.place, location,
      trainers:group.trainers, phones:group.phones,
    }));
  }));
  root.innerHTML = `<div class="venue-search-box"><div class="venue-search-top"><div><p class="venue-search-kicker">УСПЕХ / МЕСТА ТРЕНИРОВОК</p><h3>НАЙДИ СВОЙ ЗАЛ</h3><p>Поиск по населённому пункту, школе или тренеру.</p></div><span class="venue-search-count" aria-live="polite"></span></div><label class="venue-search-field"><span class="sr-only">Поиск зала</span><input type="search" placeholder="Например: Кропоткин, школа № 2 или Мамои" autocomplete="off"><span aria-hidden="true">⌕</span></label><div class="venue-search-results"></div></div>`;
  const input = root.querySelector('input');
  const results = root.querySelector('.venue-search-results');
  const count = root.querySelector('.venue-search-count');
  function render() {
    const query = norm(input.value.trim());
    const found = records.filter(record => norm([record.place, record.location, ...record.trainers].join(' ')).includes(query));
    count.textContent = `${found.length} ${found.length === 1 ? 'зал' : 'зала / места'}`;
    results.innerHTML = found.length ? found.map(record => `<article class="venue-search-card" data-venue="${record.id}"><div class="venue-search-card-main"><span class="venue-card-place">${esc(record.place)}</span><h4>${esc(record.location)}</h4><p class="venue-card-trainer">${record.trainers.map(esc).join('<br>')}</p></div><div class="venue-card-contacts">${record.phones.map((phone, index) => `<a href="${tel(phone)}">${esc(phone)}${index ? '<small>Доп. контакт</small>' : '<span>Позвонить ↗</span>'}</a>`).join('')}</div></article>`).join('') : '<p class="venue-search-empty">Ничего не найдено. Проверьте написание или очистите поиск.</p>';
    results.querySelectorAll('.venue-search-card').forEach((card, index) => { card.style.setProperty('--venue-delay', `${Math.min(index, 8) * 35}ms`); });
  }
  input.addEventListener('input', render);
  render();
})();
