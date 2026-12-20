import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data/venues.js',import.meta.url),'utf8'),context);
const data=context.window;
test('все предоставленные места и контакты сохранены',()=>{
  assert.equal(data.USPEH_VENUES.length,17);
  const groups=data.USPEH_VENUES.flatMap(p=>p.groups);
  assert.equal(groups.length,20);
  assert.equal(groups.flatMap(g=>g.phones).length,21);
  assert.equal(groups.flatMap(g=>g.locations).length,7);
  for(const place of ['Ст. Малороссийский (Тихорецкий район)','Ст. Хоперская (Тихорецкий район)']) {
    const venue=data.USPEH_VENUES.find(item=>item.place===place);
    assert.ok(venue);
    assert.equal(venue.groups[0].trainers[0],'Петросян Арман');
    assert.equal(venue.groups[0].phones[0],'+7 (918) 319-80-68');
    assert.equal(venue.groups[0].locations.length,0);
  }
  for(const place of ['Станица Майкопская','Станица Венцы','Станица Отрадо-Ольгинская','Ст. Отрадо-Кубанское','Город Гулькевичи']) {
    const venue=data.USPEH_VENUES.find(item=>item.place===place);
    assert.ok(venue, place);
    assert.equal(venue.groups[0].trainers[0],'Сенсей Капенский Денис Владимирович');
    assert.equal(venue.groups[0].phones[0],'+7 (918) 011-38-67');
    assert.equal(venue.groups[0].locations.length,0);
  }
  for(const place of ['Станица Дмитриевская','Ст. М.Горький','Станица Темижбекская']) {
    const venue=data.USPEH_VENUES.find(item=>item.place===place);
    assert.ok(venue, place);
    assert.equal(venue.groups[0].trainers[0],'Омельченко Станислав');
    assert.equal(venue.groups[0].phones[0],'8 (928) 411-86-89');
    assert.equal(venue.groups[0].locations.length,0);
  }
  for(const group of groups) for(const phone of group.phones) assert.equal(phone.replace(/\D/g,'').length,11);
});
test('руководитель указан подтверждённым; фото и биография не придуманы',()=>{
  assert.equal(data.USPEH_LEADERSHIP.confirmed,true);
  assert.equal(data.USPEH_LEADERSHIP.image,'assets/images/Мамои Саманд.jpg');
  assert.equal(data.USPEH_LEADERSHIP.description,'');
  assert.equal(data.USPEH_COVER.length,3);
  assert.ok(data.USPEH_COVER.every(p=>!p.image));
});
