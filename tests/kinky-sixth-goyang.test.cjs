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
  '\nthis.data = { WORK, ACTORS, ROLES, PERFS, TOUR_SEAT_VENUES, perfKey, isHongPerf, seatMapForVenue };',context);
const { WORK, ACTORS, ROLES, PERFS, TOUR_SEAT_VENUES, perfKey, isHongPerf, seatMapForVenue } = context.data;
const plain = value => JSON.parse(JSON.stringify(value));
const venue = '고양아람누리 아람극장';
const goyang = PERFS.filter(p => p.venue === venue);
const csv = `2024-12-28,14:00,신재범,강홍석,나하나,전재현,고은영
2024-12-28,19:00,신재범,강홍석,나하나,전재현,고은영
2024-12-29,14:00,김호영,최재림,김지우,고창석,이윤하
2024-12-29,19:00,김호영,최재림,김환희,전재현,이윤하`;

test('Goyang preserves all four confirmed casts and the December 28-only Hong filter', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.goyangPeriod), { start:'2024-12-28', end:'2024-12-29' });
  assert.equal(goyang.length, 4);
  assert.equal(new Set(PERFS.map(perfKey)).size, PERFS.length);
  assert.deepEqual(plain(goyang.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))),csv.split('\n'));
  assert.deepEqual(plain(goyang.filter(isHongPerf).map(perfKey)), ['2024|12|28|14:00','2024|12|28|19:00']);
  for (const p of goyang) {
    assert.equal(p.region, '고양');
    assert.equal(p.detailUrl, 'https://nol.yanolja.com/ticket/products/24014894');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
  assert.deepEqual([...new Set(goyang.map(p => ACTORS[p.cast.nicola].name))].sort(), ['고은영','이윤하']);
});

test('Goyang retains only the two final casting changes and renders their real detail-sheet histories', () => {
  const changes = {
    '2024|12|28|14:00': { role:'롤라', from:'서경수', to:'강홍석', when:'공식 공지 확인' },
    '2024|12|29|19:00': { role:'롤라', from:'강홍석', to:'최재림', when:'공식 공지 확인' }
  };
  assert.equal(goyang.filter(p => p.history).length, 2);
  const app = read('schedule-app.js');
  vm.runInContext(app.slice(app.indexOf('function sheetHTML (p)'),app.indexOf('function openSheet (p)')),context);
  for (const p of goyang) {
    assert.deepEqual(plain(p.history || null), changes[perfKey(p)] || null);
    const sheet = context.sheetHTML(p);
    assert.equal(sheet.venue, venue);
    if (p.history) {
      assert(sheet.hist.includes(`${p.history.from} → ${p.history.to}`));
      assert(sheet.hist.includes(p.history.when));
      assert.match(sheet.kicker, /np-mini hist/);
    } else {
      assert.equal(p.history, undefined);
      assert.equal(sheet.hist, '');
      assert.doesNotMatch(sheet.kicker, /np-mini hist|캐스팅 변경/);
    }
  }
});

test('Goyang performance metadata retains its confirmed OP notice and uses the shared physical map', () => {
  for (const p of goyang) {
    assert.equal(p.notice, 'OP석에서는 배우의 이동·착석 동작에 따라 일부 장면이 보이지 않을 수 있습니다.');
    assert.deepEqual(Object.keys(p).filter(key => /op|seat/i.test(key)), []);
  }
  assert.equal(seatMapForVenue(venue), TOUR_SEAT_VENUES[venue].map);
  assert.equal(seatMapForVenue(venue).floors.length, 4);
});

test('Goyang seasons retain one venue code and the sixth selector restores actual OP IDs', () => {
  const seventh = vm.runInNewContext(read('venues/seat-maps.js') + '\n' + read('productions/kinky-boots-2025-2026-7th/data/seat-map.js') + '\nTOUR_SEAT_VENUES');
  assert.equal(TOUR_SEAT_VENUES[venue].code, 'GOY');
  assert.equal(seventh[venue].code, 'GOY');
  assert.equal(TOUR_SEAT_VENUES[venue].map.venue, seventh[venue].map.venue);
  const app = read('schedule-app.js');
  vm.runInContext(app.slice(app.indexOf('function seatSelectHTML ('),app.indexOf('/* 선택이 바뀌면')),context);
  const select = (html,name) => html.match(new RegExp('<select class="' + name + '"[^>]*>([\\s\\S]*?)</select>'))[1];
  const html = context.seatSelectHTML({ seat:'TV:GOY:1:OP:1:1' },goyang[0]);
  assert.match(select(html,'js-sf'), /value="1" selected/);
  assert.match(select(html,'js-sr'), /value="OP\|1" selected/);
  assert.match(select(html,'js-sn'), /value="TV:GOY:1:OP:1:1" selected/);
  for (const floor of [2,3,4]) {
    const upper = context.seatSelectHTML({ seat:`TV:GOY:${floor}:A:1:1` },goyang[0]);
    assert.doesNotMatch(select(upper,'js-sr'), /value="OP\|/);
  }
});
