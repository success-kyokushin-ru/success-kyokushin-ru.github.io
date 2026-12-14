(() => {
  // Пять редактируемых блоков. Названия-заготовки не обозначают состав групп.
  // Укажите name, age, place, trainer и sessions после подтверждения расписания.
  // sessions: [{ days: ['Пн', 'Ср', 'Пт'], start: '18:00', end: '19:00' }]
  const schedules = [
    { id: 'group-1', name: 'Группа 1', age: '', place: '', trainer: '', sessions: [] },
    { id: 'group-2', name: 'Группа 1', age: '', place: '', trainer: '', sessions: [] },
    { id: 'group-3', name: 'Группа 1', age: '', place: '', trainer: '', sessions: [] },
    { id: 'group-4', name: 'Группа 1', age: '', place: '', trainer: '', sessions: [] },
    { id: 'group-5', name: 'Группа 1', age: '', place: '', trainer: '', sessions: [] },
  ];
  window.USPEH_SCHEDULE = { schedules };
})();
