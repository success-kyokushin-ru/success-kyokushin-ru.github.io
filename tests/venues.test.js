import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data/venues.js',import.meta.url),'utf8'),context);
const data=context.window;
test('все предоставленные места и контакты сохранены',()=>{
  assert.equal(data.USPEH_VENUES.length,8);
  const groups=data.USPEH_VENUES.flatMap(p=>p.groups);
  assert.equal(groups.length,11);
  assert.equal(groups.flatMap(g=>g.phones).length,12);
  assert.equal(groups.flatMap(g=>g.locations).length,7);
  for(const group of groups) for(const phone of group.phones) assert.equal(phone.replace(/\D/g,'').length,11);
});
test('руководитель не обозначен подтверждённым; фото и биография не придуманы',()=>{
  assert.equal(data.USPEH_LEADERSHIP.confirmed,false);
  assert.equal(data.USPEH_LEADERSHIP.image,'');
  assert.equal(data.USPEH_LEADERSHIP.description,'');
  assert.equal(data.USPEH_COVER.length,3);
  assert.ok(data.USPEH_COVER.every(p=>!p.image));
});
