/* Data-driven sections; classic script also works with file://. */
(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tel = phone => '+7' + phone.replace(/\D/g,'').slice(-10);
  const link = (phone, extra='') => `<a class="venue-phone" href="tel:${tel(phone)}">${esc(phone)} <span>${extra || '↗'}</span></a>`;
  function portrait(image, label, position) {
    const wrapper = document.createElement('div'); wrapper.className='photo editorial-photo';
    wrapper.innerHTML=`<div class="photo-design" aria-hidden="true"><div class="photo-ring"></div><span class="photo-kanji">押忍</span></div><div class="photo-label"><span>${esc(label)}<small>МЕСТО ДЛЯ ВАШЕЙ ФОТОГРАФИИ</small></span></div>`;
    if (image) { const img = document.createElement('img'); img.src=image; img.alt=label; img.loading='lazy'; img.style.objectPosition=position || '50% 50%'; img.addEventListener('load',()=>wrapper.classList.add('is-loaded')); wrapper.append(img); }
    return wrapper;
  }
  const leader=window.USPEH_LEADERSHIP, card=document.querySelector('.leadership-card');
  card.append(portrait(leader.image,'Фотография руководителя Федерации',leader.position));
  const copy=document.createElement('div'); copy.className='leadership-copy';
  copy.innerHTML=`<p class="eyebrow">ФЕДЕРАЦИЯ / КИОКУШИНКАЙ</p><h3>${esc(leader.name)}</h3><p class="leadership-role">${esc(leader.role)}</p>${!leader.confirmed ? '<p class="leadership-verification">ФИО и официальная должность требуют подтверждения перед публикацией.</p>' : ''}${leader.description ? `<p class="leadership-bio">${esc(leader.description)}</p>` : '<p class="leadership-bio">Информация о деятельности Федерации будет добавлена после согласования.</p>'}<div class="leadership-contact"><span>ЗАНЯТИЯ · СТАНИЦА КАВКАЗСКАЯ · СК «ПРОМЕТЕЙ»</span>${link('8 (918) 984-35-72')}</div><a class="text-link dark-link" href="#venues">Залы и контакты тренеров ↗</a>`;
  card.append(copy);
  const cover=document.querySelector('.cover-photo-grid');
  window.USPEH_COVER.forEach((item,i)=>{ const figure=document.createElement('figure'); figure.className=`cover-photo cover-photo-${i}`; figure.append(portrait(item.image,item.title,item.position)); const caption=document.createElement('figcaption'); caption.textContent=item.label; figure.append(caption); cover.append(figure); });
})();
