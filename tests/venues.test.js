import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data/venues.js',import.meta.url),'utf8'),context);
const data=context.window;
test('все предоставленные места и контакты сохранены',()=>{
  assert.equal(data.USPEH_VENUES.length,18);
  const groups=data.USPEH_VENUES.flatMap(p=>p.groups);
  assert.equal(groups.length,22);
  assert.equal(groups.flatMap(g=>g.phones).length,23);
  assert.equal(groups.flatMap(g=>g.locations).length,12);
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
  for(const [place, school] of [
    ['Пос. им. М. Горького','СОШ № 8'],
    ['Станица Дмитриевская','СОШ № 13'],
    ['Станица Темижбекская','СОШ № 18'],
    ['Станица Кавказская','СОШ № 12'],
    ['Ставропольский край, совхоз Темижбекский','СОШ № 4'],
  ]) {
    const venue=data.USPEH_VENUES.find(item=>item.place===place);
    assert.ok(venue, place);
    const group=venue.groups.find(item=>item.trainers.includes('Омельченко Станислав'));
    assert.ok(group, place);
    assert.equal(group.phones[0],'8 (928) 411-86-89');
    assert.deepEqual([...group.locations],[school]);
  }
  for(const group of groups) for(const phone of group.phones) assert.equal(phone.replace(/\D/g,'').length,11);
});
test('руководитель указан подтверждённым; фото и биография не придуманы',()=>{
  assert.equal(data.USPEH_LEADERSHIP.confirmed,true);
  assert.equal(data.USPEH_LEADERSHIP.image,'assets/images/Мамои Саманд.jpg');
  assert.equal(data.USPEH_LEADERSHIP.description,'');
  assert.equal(data.USPEH_COVER.length,3);
  assert.deepEqual([...data.USPEH_COVER.map(p=>p.image)],[
    'assets/images/dojo-training-poster.jpg',
    'assets/images/cover-self-work.jpg',
    'assets/images/cover-together.jpg',
  ]);
  for(const item of data.USPEH_COVER) assert.ok(fs.existsSync(new URL('../'+item.image,import.meta.url)),item.image);
  assert.equal(data.USPEH_COVER[0].video,'assets/video/dojo-training.mp4');
  assert.ok(fs.existsSync(new URL('../'+data.USPEH_COVER[0].video,import.meta.url)));
  assert.ok(data.USPEH_COVER.slice(1).every(p=>!p.video));
});
