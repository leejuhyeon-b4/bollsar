const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const read = path => fs.readFileSync(path, 'utf8');
const base = 'productions/kinky-boots-2024-2025-6th/data/';
const theme = 'themes/kinky-boots-2024-2025-6th-lola/';
const source = read('venues/seat-maps.js') + '\n' + ['schedule.js', 'seat-map.js'].map(file => read(base + file)).join('\n') + '\n' + read('data.js');
const context = vm.createContext({});
vm.runInContext(source + '\nthis.data = {WORK, ACTORS, ROLES, PERFS, SEAT_MAP, TOUR_SEAT_VENUES, perfKey, perfFromKey, seatMapForVenue};', context);
const { WORK, ACTORS, ROLES, PERFS, SEAT_MAP, TOUR_SEAT_VENUES, perfKey, perfFromKey, seatMapForVenue } = context.data;
const plain = value => JSON.parse(JSON.stringify(value));
const busan = PERFS.filter(p => p.venue === '부산 드림씨어터');
const csv = `2024-11-23,14:00,신재범,강홍석,김지우,전재현,고은영
2024-11-23,19:00,김호영,강홍석,김지우,전재현,고은영
2024-11-24,14:00,신재범,최재림,김환희,고창석,고은영
2024-11-24,19:00,김호영,최재림,나하나,고창석,고은영
2024-11-30,14:00,신재범,강홍석,김지우,고창석,이윤하
2024-11-30,19:00,김호영,강홍석,김지우,고창석,이윤하
2024-12-01,14:00,신재범,강홍석,나하나,전재현,이윤하
2024-12-01,19:00,김호영,박은태,나하나,전재현,이윤하`;

test('Busan contains all eight final casts, five Hong rounds and unique existing-format record keys', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.busanPeriod), { start:'2024-11-23', end:'2024-12-01' });
  assert.equal(PERFS.length, 125);
  assert.equal(new Set(PERFS.map(perfKey)).size, 125);
  assert.equal(PERFS.filter(p => p.cast.lola === 'hong').length, 47);
  assert.equal(busan.length, 8);
  assert.equal(busan.filter(p => p.cast.lola === 'hong').length, 5);
  assert.deepEqual(plain(busan.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`, p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))), csv.split('\n'));
  for (const p of busan) {
    assert.equal(p.region, '부산');
    assert.equal(perfFromKey(perfKey(p)), p);
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
  assert.equal(SEAT_MAP.venue, WORK.venue);
  assert.equal(TOUR_SEAT_VENUES['부산 드림씨어터'].code, 'BSN');
  assert.equal(seatMapForVenue('부산 드림씨어터').venue, '부산 드림씨어터');
});

test('five official Busan changes preserve each original Lola alongside the final cast', () => {
  const originals = {
    '2024|11|23|19:00':'서경수', '2024|11|24|19:00':'서경수',
    '2024|11|30|14:00':'서경수', '2024|12|1|14:00':'서경수',
    '2024|12|1|19:00':'강홍석'
  };
  assert.equal(PERFS.filter(p => p.history).length, 20);
  assert.equal(busan.filter(p => p.history).length, 5);
  for (const p of busan) {
    const from = originals[perfKey(p)];
    assert.deepEqual(plain(p.history || null), from ? {
      role:'롤라', from, to:ACTORS[p.cast.lola].name, when:'공식 공지 확인'
    } : null);
  }
});

test('sixth lead and list show each performance venue across registered cities', () => {
  const view = read(theme + 'scheduletab/view.js');
  const ctx = vm.createContext({ window:{ setTimeout() {} }, syncKinkyBellCounter() {} });
  vm.runInContext(view.slice(view.indexOf('  function leadHTML('), view.indexOf('  function calendarCellHTML(')) +
    view.slice(view.indexOf('  function entryHTML('), view.indexOf('  function listHTML(')), ctx);
  for (const p of [PERFS[0], ...PERFS.filter(p => p.venue)]) {
    const displayVenue = p.venue || WORK.venue;
    const props = { p, WORK, displayVenue, role:'롤라', deck:'', ended:true, dowShort:() => '토', key:perfKey(p), badges:'' };
    for (const render of [ctx.leadHTML, ctx.entryHTML]) {
      const html = render(props);
      assert(html.includes(displayVenue));
      if (p.venue) assert(!html.includes(WORK.venue), 'Regional rounds must not be labelled Blue Square');
    }
  }
});

test('an unregistered venue disables Seoul seat fields and explains record-only saving', () => {
  const app = read('settlement-app.js');
  const start = app.indexOf('    const updateAddSeatFields = () => {');
  const end = app.indexOf("    recPerf.addEventListener('change'", start);
  const controls = Array.from({ length:3 }, () => ({ disabled:false }));
  const hint = {};
  const form = { querySelector:() => hint };
  const recPerf = { value:perfKey(busan[0]), closest:() => form };
  const unknownVenue = '미등록 지방 공연장';
  const ctx = vm.createContext({
    recPerf, WORK, TOUR_SEAT_VENUES:{}, seatMapForVenue:venue => venue === WORK.venue ? SEAT_MAP : null,
    perfFromKey:key => key === perfKey(busan[0]) ? { ...busan[0],venue:unknownVenue } : perfFromKey(key),
    isTourPerf:p => !!p?.venue && p.venue !== WORK.venue,
    $:selector => controls[['.js-nf','.js-nr','.js-nn'].indexOf(selector)]
  });
  vm.runInContext(app.slice(start,end) + '\nupdateAddSeatFields();', ctx);
  assert(controls.every(control => control.disabled));
  assert.match(hint.textContent, /좌석 정보가 아직 등록되지 않아 관극 기록만 저장/);
  assert.equal(hint.hidden, false);
  recPerf.value = perfKey(PERFS[0]);
  vm.runInContext('updateAddSeatFields();', ctx);
  assert(controls.every(control => !control.disabled));
  assert.equal(hint.hidden, true);
  ctx.TOUR_SEAT_VENUES = { [unknownVenue]:{ code:'UNKNOWN' } };
  recPerf.value = perfKey(busan[0]);
  vm.runInContext('updateAddSeatFields();', ctx);
  assert.match(hint.textContent, /스케줄 탭에서 해당 공연장 좌석을 선택/);
});

test('sixth PNG separates Busan counts and never paints Busan records on Seoul seats', () => {
  const exporter = read(theme + 'settlement/export.js');
  class Element {
    constructor() { this.children = []; this.dataset = {}; }
    append(...children) { this.children.push(...children); }
  }
  const regionalStats = new Element();
  regionalStats.querySelectorAll = () => regionalStats.children.map(row => row.children[1]);
  const total = {};
  const seat = { dataset:{ seat:'1-1-8', number:'8' }, style:{}, classList:{ toggle(_,on) { seat.on = on; } } };
  const document = {
    getElementById:id => id === 'regional-stats' ? regionalStats : total,
    createElement:() => new Element(),
    querySelectorAll:selector => selector === '.seat-cell' ? [seat] : []
  };
  const ctx = vm.createContext({ window:{}, document, WORK, SEAT_MAP, PERFS, SEAT_COLORS:[], seatMapForVenue, exportSeatMap:SEAT_MAP, renderSeatMap() {}, fitSeatMap() {} });
  const start = exporter.indexOf('const regionalVenues =');
  vm.runInContext(exporter.slice(start, exporter.indexOf('window.setSettlementPreview({', start)), ctx);
  const count = regionalStats.querySelectorAll()[0];
  assert.equal(count.dataset.venue, '부산 드림씨어터');
  const record = perf => ({ perf, rec:{ seat:'1-1-8' } });
  ctx.window.setSettlementPreview({ records:[record(busan[0])] });
  assert.equal(total.textContent, '1 / 125');
  assert.equal(count.textContent, '1 / 8');
  assert.equal(seat.on, false);
  ctx.window.setSettlementPreview({ records:[record(PERFS[0]),record(busan[0])], performances:PERFS.filter(p => p.cast.lola === 'hong') });
  assert.equal(total.textContent, '2 / 47');
  assert.equal(count.textContent, '1 / 5');
  assert.equal(seat.on, true);
  const gwangju = PERFS.filter(p => p.venue === '광주예술의전당 대극장');
  const gwangjuCount = regionalStats.querySelectorAll().find(count => count.dataset.venue === gwangju[0].venue);
  ctx.window.setSettlementPreview({ records:gwangju.map(record) });
  assert.equal(total.textContent, '4 / 125');
  assert.equal(count.textContent, '0 / 8');
  assert.equal(gwangjuCount.textContent, '4 / 4');
  assert.equal(seat.on, false, 'Gwangju seats must not paint the Seoul map');
  ctx.window.setSettlementPreview({ records:[record(PERFS[0])], performances:PERFS.filter(p => !p.venue), includeTour:false });
  assert.equal(total.textContent, '1 / 85');
  assert.equal(regionalStats.hidden, true);
});
