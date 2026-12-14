(() => {
function validateApplication(data = {}) {
  const errors = {};
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
  const age = String(data.age ?? '').trim();
  const comment = typeof data.comment === 'string' ? data.comment.trim() : '';
  if (name.length < 2 || name.length > 80) errors.name = 'Укажите имя: от 2 до 80 символов.';
  if (!/^\d{1,2}$/.test(age) || Number(age) < 4 || Number(age) > 99) errors.age = 'Укажите возраст от 4 до 99 лет.';
  if (!/^[+\d\s()\-]+$/.test(phone) || !/^[78]\d{10}$/.test(phone.replace(/\D/g, ''))) errors.phone = 'Укажите российский номер: +7 и 10 цифр.';
  if (comment.length > 1000) errors.comment = 'Не более 1000 символов.';
  if (data.consent !== true) errors.consent = 'Подтвердите согласие на передачу данных.';
  return { errors, value: { name, age, phone, comment } };
}

function applicationText(value) {
  return `Заявка на пробную тренировку в клуб «Успех»\nИмя: ${value.name}\nВозраст: ${value.age}\nТелефон: ${value.phone}\nКомментарий: ${value.comment || '—'}`;
}

window.USPEH_VALIDATION = { validateApplication, applicationText };
})();
