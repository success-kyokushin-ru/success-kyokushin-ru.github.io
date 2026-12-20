# Счётчик посещений

Плашка в подвале показывает количество уникальных браузеров **с момента подключения** базы. Она не знает число людей или предыдущие посещения. Идентификатор браузера хранится в `localStorage` и передаётся только в Worker; при выключенном хранилище или недоступном API отображается «Нет данных».

Чтобы включить счётчик на опубликованном сайте:

1. В каталоге `integrations` создайте базу Cloudflare D1: `npx wrangler d1 create uspeh-visitors`.
2. Добавьте в `wrangler.toml` блок (подставьте `database_id` из вывода команды):

   ```toml
   [[d1_databases]]
   binding = "VISITORS_DB"
   database_name = "uspeh-visitors"
   database_id = "<ID из Cloudflare>"
   ```

3. Создайте таблицу: `npx wrangler d1 execute uspeh-visitors --remote --file=visitors.sql` (из каталога `integrations`).
4. Опубликуйте Worker: `npx wrangler deploy` (из того же каталога).
5. Опубликуйте `index.html`, `assets/js/visitor-count.js` и `assets/css/styles.css` на GitHub Pages с сохранением путей.

Без шагов 1–4 числовое значение на сайте не появится. Никакие токены не нужно добавлять в файлы сайта.
