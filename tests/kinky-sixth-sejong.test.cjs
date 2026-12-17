const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const base = 'productions/kinky-boots-2024-2025-6th/data/';
const source = fs.readFileSync('venues/seat-maps.js','utf8') + '\n' + ['schedule.js','seat-map.js'].map(file => fs.readFileSync(base + file,'utf8')).join('\n') + '\n' + fs.readFileSync('data.js','utf8');
const context = vm.createContext({ track(){}, render(){}, writes:0 });
const { WORK, ACTORS, ROLES, PERFS, VENUE_SEAT_MAPS, perfKey, isHongPerf, seatMapForVenue, seatChoiceRows, seatLabel } =
  vm.runInContext(source + '\n({ WORK, ACTORS, ROLES, PERFS, VENUE_SEAT_MAPS, perfKey, isHongPerf, seatMapForVenue, seatChoiceRows, seatLabel })',context);
const plain = value => JSON.parse(JSON.stringify(value));
const venue = '세종예술의전당 대공연장';
const sejong = PERFS.filter(p => p.venue === venue);
const csv = `2025-01-04,14:00,신재범,최재림,나하나,전재현,이윤하
2025-01-04,19:00,김호영,서경수,김지우,고창석,이윤하
2025-01-05,14:00,신재범,서경수,김환희,전재현,고은영
2025-01-05,19:00,김호영,강홍석,김환희,전재현,고은영`;

test('Sejong preserves all four confirmed casts across the year boundary and only the January 5 evening Hong round', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.sejongPeriod), { start:'2025-01-04', end:'2025-01-05' });
  assert.equal(sejong.length, 4);
  assert.equal(new Set(PERFS.map(perfKey)).size, PERFS.length);
  assert.deepEqual(plain(sejong.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))),csv.split('\n'));
  assert.deepEqual(plain(sejong.filter(isHongPerf).map(perfKey)), ['2025|1|5|19:00']);
  for (const p of sejong) {
    assert.equal(p.region, '세종');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
});

test('Sejong links its four performances to the season layout and preserves performance metadata', () => {
  for (const p of sejong) {
    assert.equal(p.detailUrl, 'https://www.sjac.or.kr/base/nrr/performance/read?menuLevel=2&menuNo=76&performanceNo=432');
    assert.equal(p.history, undefined);
    assert.equal(p.events, undefined);
  }
  assert.notEqual(seatMapForVenue(venue), VENUE_SEAT_MAPS.SEJ);
});

test('Sejong selectable numbers match the official season image with 704 first-floor and 316 second-floor seats', () => {
  const map = seatMapForVenue(venue);
  const [lower,upper] = map.floors;
  const options = floor => Object.fromEntries(seatChoiceRows(floor).map(row => [
    row.r,row.seats.map(s => Number(s.label.replace(/^W/,'')))
  ]));
  const first = options(lower), second = options(upper);
  const range = (from,to) => Array.from({length:to-from+1},(_,i)=>from+i);
  const limitsB = [13,13,14,14,14,15,15,16,16,17,17,18,18,19,20,20,20,21];
  for (const [i, end] of limitsB.entries()) {
    const row = i+1;
    assert.deepEqual(plain(first['A|'+row]),row<=12?range(2,9):row===13?range(4,9):range(row===18?2:1,12));
    assert.deepEqual(plain(first['B|'+row]),range(1,end));
    assert.deepEqual(plain(first['C|'+row]),range(1,row<=12?8:row===13?6:row===18?11:12));
  }
  assert.equal(Object.keys(first).length,59);
  assert.deepEqual(plain([first['OP|1'],first['OP|2'],first['OP|3']]),[range(2,20),range(1,21),range(1,22)]);
  for (const zone of ['BOX1','BOX2']) assert.deepEqual(plain(first[zone+'|']),range(1,10));
  for (const [i, end] of [15,16,17,18,19,19,20].entries()) {
    const row = i+1;
    assert.deepEqual(plain(second['D|'+row]),range(row===7?3:1,14));
    assert.deepEqual(plain(second['E|'+row]),range(1,end));
    assert.deepEqual(plain(second['F|'+row]),range(1,row===7?12:14));
  }
  assert.equal(Object.keys(second).length,21);
  assert.deepEqual(plain([lower,upper].map(f => f.rows.reduce((sum,r)=>sum+r.seats.length,0))),[704,316]);
  assert.deepEqual(plain(VENUE_SEAT_MAPS.SEJ.floors.map(f => f.rows.reduce((sum,r)=>sum+r.seats.length,0))),[726,320]);
  for (const floor of [lower,upper]) {
    const seats = floor.rows.flatMap(r=>r.seats);
    assert.equal(new Set(seats.map(s=>s.id)).size,seats.length);
    for (const row of floor.rows) {
      assert.equal(new Set(row.seats.map(s=>s.col)).size,row.seats.length);
      assert(row.seats.every(s=>s.col>0&&s.col<=floor.cols));
      for (const header of row.headers) {
        assert(header.col>0&&header.col+header.span-1<=floor.cols);
        assert(!row.seats.some(s=>s.col>=header.col&&s.col<header.col+header.span));
      }
    }
  }
  assert.equal(lower.rows.find(r=>r.r==='cross-aisle').seats.length,0);
  const rowStart = (floor, id, zone) => floor.rows.find(r=>r.r===id).seats.find(s=>s.zone===zone).col;
  assert.deepEqual(['OP1','OP2','OP3'].map(id => rowStart(lower,id,'OP')),[9,8,8]);
  assert.deepEqual(['1','13','14','18'].map(id => rowStart(lower,id,'A')),[5,7,1,2]);
  assert.deepEqual(['1','13','14','18'].map(id => rowStart(lower,id,'B')),[18,16,15,14]);
  for (const id of ['6','8','9','11','13']) {
    assert.equal(rowStart(lower,id,'BOX1'),1);
    assert.equal(rowStart(lower,id,'BOX2'),47);
  }
  assert.deepEqual(['1','4','7'].map(id => rowStart(upper,id,'E')),[21,19,18]);
  assert.match(seatLabel('TV:SEJ:1:WC:1:11',map),/휠체어석 W11 · 기존 기록$/);
});

test('Sejong saves known seats and preserves existing records when a gap, wrong floor or foreign ID is submitted', () => {
  const app = fs.readFileSync('schedule-app.js','utf8');
  vm.runInContext(app.slice(app.indexOf('function setSeatForPerf ('),app.indexOf('/* ═══ 좌석 선택'))+'\n'+
    app.slice(app.indexOf('function seatSelectHTML ('),app.indexOf('/* 선택이 바뀌면'))+`
    saveRecords=()=>{writes++;};
    this.recordApi={
      seed(p,seat){MY_RECORDS=[{key:perfKey(p),seat}];},
      record(p){return recordFor(p);}, setSeatForPerf,seatSelectHTML
    };`,context);
  const api = context.recordApi, perf = sejong[0], seat = 'TV:SEJ:1:OP:3:22';
  api.seed(perf,null);
  api.setSeatForPerf(perf,seat);
  assert.equal(api.record(perf).seat,seat);
  assert.match(api.seatSelectHTML(api.record(perf),perf),/value="TV:SEJ:1:OP:3:22" selected/);
  for (const missing of ['TV:SEJ:1:OP:1:1','TV:SEJ:1:A:19:6','TV:SEJ:1:B:19:3',
    'TV:SEJ:1:WC:1:11','TV:SEJ:2:D:7:2','TV:SEJ:2:BOX4:1:1','TV:GOY:1:A:1:2','']) {
    api.setSeatForPerf(perf,missing);
    assert.equal(api.record(perf).seat,seat);
  }
  assert.equal(context.writes,1);
  api.seed(perf,'TV:SEJ:1:WC:1:11');
  assert.match(api.seatSelectHTML(api.record(perf),perf),/기존 좌석은 보존했습니다/);
  assert.equal(api.record(perf).seat,'TV:SEJ:1:WC:1:11');
  api.setSeatForPerf(perf,null);
  assert.equal(api.record(perf).seat,null);
  assert.match(api.seatSelectHTML(api.record(perf),perf),/좌석 선택/);
});
