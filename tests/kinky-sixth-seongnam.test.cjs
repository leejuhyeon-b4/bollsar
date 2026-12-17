const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const read = file => fs.readFileSync(file,'utf8');
const base = 'productions/kinky-boots-2024-2025-6th/data/';
const context = vm.createContext({
  loggedIn:false,
  dowShort:p => ['일','월','화','수','목','금','토'][new Date(p.y,p.m - 1,p.d).getDay()],
  SCHEDULE_VIEW:{ sheetFrameHTML:args => args }
});
vm.runInContext(read('venues/seat-maps.js') + '\n' + read(base + 'schedule.js') + '\n' + read(base + 'seat-map.js') + '\n' + read('data.js') +
  '\nthis.data = { WORK, ACTORS, ROLES, PERFS, perfKey, seatMapForVenue };',context);
const { WORK, ACTORS, ROLES, PERFS, perfKey, seatMapForVenue } = context.data;
const plain = value => JSON.parse(JSON.stringify(value));
const venue = '성남아트센터 오페라하우스';
const seongnam = PERFS.filter(p => p.venue === venue);
const csv = `2024-12-21,14:00,신재범,강홍석,김환희,전재현,고은영
2024-12-21,19:00,김호영,강홍석,김환희,전재현,고은영
2024-12-22,14:00,신재범,강홍석,김지우,고창석,이윤하
2024-12-22,19:00,김호영,강홍석,나하나,전재현,이윤하`;

test('Seongnam preserves all four final casts, product source and registered venue map', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.seongnamPeriod), { start:'2024-12-21', end:'2024-12-22' });
  assert.equal(seongnam.length, 4);
  assert.equal(seongnam.filter(p => p.cast.lola === 'hong').length, 4);
  assert.equal(new Set(PERFS.map(perfKey)).size, PERFS.length);
  assert.deepEqual(plain(seongnam.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))),csv.split('\n'));
  for (const p of seongnam) {
    assert.equal(p.region, '성남');
    assert.equal(p.detailUrl, 'https://nol.yanolja.com/ticket/products/24014808');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
  assert.equal(seatMapForVenue(venue).venue, venue);
});

test('Seongnam retains three changed rounds, including the intermediate December 21 evening casting', () => {
  const changes = {
    '2024|12|21|14:00': { role:'롤라', from:'최재림', to:'강홍석', when:'공식 공지 확인 · 건강 문제' },
    '2024|12|21|19:00': { role:'롤라', from:'강홍석 → 최재림', to:'강홍석', when:'사용자·기사 확인 · 중간 변경 포함' },
    '2024|12|22|14:00': { role:'롤라', from:'서경수', to:'강홍석', when:'공식 공지 확인 · 건강 문제' }
  };
  assert.equal(seongnam.filter(p => p.history).length, 3);
  for (const p of seongnam) assert.deepEqual(plain(p.history || null), changes[perfKey(p)] || null);
  assert.equal(seongnam.find(p => p.d === 22 && p.t === '19:00').history, undefined);
});

test('the real detail sheet renders the complete three-stage path and no history badge on December 22 evening', () => {
  const app = read('schedule-app.js');
  vm.runInContext(app.slice(app.indexOf('function sheetHTML (p)'),app.indexOf('function openSheet (p)')),context);
  for (const p of seongnam) {
    const sheet = context.sheetHTML(p);
    assert.equal(sheet.venue, venue);
    if (p.history) {
      assert(sheet.hist.includes(`${p.history.from} → ${p.history.to}`));
      assert(sheet.hist.includes(p.history.when));
      assert.match(sheet.kicker, /np-mini hist/);
    } else {
      assert.equal(sheet.hist, '');
      assert.doesNotMatch(sheet.kicker, /np-mini hist|캐스팅 변경/);
    }
  }
  const evening = context.sheetHTML(seongnam.find(p => p.d === 21 && p.t === '19:00'));
  assert.match(evening.hist, /강홍석 → 최재림 → 강홍석/);
});
