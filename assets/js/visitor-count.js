/* Counts browsers, not people. No local estimate is shown if the Worker/D1 is unavailable. */
(() => {
  const element = document.querySelector('#visitor-count');
  const api = window.USPEH_INTEGRATIONS?.apiBase?.replace(/\/$/, '');
  if (!element || !api || !crypto.randomUUID) return;
  let id;
  try {
    id = localStorage.getItem('uspeh-visitor-id');
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem('uspeh-visitor-id', id);
    }
  } catch { return; }
  fetch(`${api}/api/visitors`, {
    method:'POST', headers:{ 'Content-Type':'application/json' },
    body:JSON.stringify({ id }), credentials:'omit',
  }).then(response => {
    if (!response.ok) throw new Error('Visitor counter unavailable');
    return response.json();
  }).then(data => {
    if (Number.isSafeInteger(data.total) && data.total >= 0) element.textContent = new Intl.NumberFormat('ru-RU').format(data.total);
  }).catch(() => {});
})();
