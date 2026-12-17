const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const base = 'productions/kinky-boots-2024-2025-6th/data/';
const schedule = fs.readFileSync(base + 'schedule.js', 'utf8');
const venueMaps = fs.readFileSync('venues/seat-maps.js','utf8');
function read (source, expression) {
  return JSON.parse(JSON.stringify(vm.runInNewContext(venueMaps + '\n' + source + '\n' + expression)));
}
const { WORK, ACTORS, ROLES, PERFS: allPerfs, RANGE } = read(schedule, '({ WORK, ACTORS, ROLES, PERFS, RANGE })');
const PERFS = allPerfs.filter(p => (p.venue || WORK.venue) === WORK.venue);
const key = p => [p.y, p.m, p.d, p.t].join('|');
// User-confirmed original casting; six changes below take precedence.
const originalCSV = `2024-09-07,14:00,김호영,강홍석,김환희,고창석,고은영
2024-09-07,19:00,이석훈,서경수,김환희,심재현,고은영
2024-09-08,14:00,신재범,강홍석,나하나,전재현,이윤하
2024-09-08,19:00,김성규,서경수,나하나,전재현,이윤하
2024-09-10,19:30,신재범,강홍석,나하나,고창석,이윤하
2024-09-11,14:30,김호영,서경수,김환희,전재현,고은영
2024-09-11,19:30,김성규,박은태,나하나,심재현,고은영
2024-09-12,19:30,이석훈,강홍석,나하나,전재현,이윤하
2024-09-13,19:30,김호영,서경수,나하나,고창석,이윤하
2024-09-14,14:00,신재범,박은태,김환희,심재현,고은영
2024-09-14,19:00,김호영,강홍석,김환희,심재현,고은영
2024-09-15,14:00,김성규,서경수,나하나,전재현,이윤하
2024-09-15,19:00,이석훈,박은태,나하나,전재현,이윤하
2024-09-17,14:00,김호영,박은태,김환희,고창석,이윤하
2024-09-17,19:00,이석훈,서경수,김환희,고창석,이윤하
2024-09-18,14:00,김성규,강홍석,나하나,심재현,고은영
2024-09-18,19:00,신재범,박은태,나하나,심재현,고은영
2024-09-20,19:30,김호영,강홍석,김환희,심재현,이윤하
2024-09-21,14:00,이석훈,박은태,나하나,전재현,고은영
2024-09-21,19:00,김호영,강홍석,나하나,전재현,고은영
2024-09-22,14:00,신재범,박은태,김환희,전재현,이윤하
2024-09-22,19:00,김성규,서경수,김환희,전재현,이윤하
2024-09-24,19:30,김성규,강홍석,김환희,고창석,고은영
2024-09-25,14:30,이석훈,서경수,나하나,심재현,이윤하
2024-09-25,19:30,신재범,강홍석,나하나,심재현,이윤하
2024-09-26,19:30,김호영,서경수,김환희,전재현,고은영
2024-09-27,19:30,이석훈,서경수,나하나,전재현,고은영
2024-09-28,14:00,신재범,서경수,김환희,전재현,이윤하
2024-09-28,19:00,김성규,박은태,김환희,전재현,이윤하
2024-09-29,14:00,이석훈,서경수,나하나,고창석,고은영
2024-09-29,19:00,김호영,박은태,나하나,고창석,고은영
2024-10-01,19:30,이석훈,최재림,김지우,심재현,고은영
2024-10-02,19:30,신재범,박은태,김지우,고창석,고은영
2024-10-03,14:00,김성규,최재림,김환희,전재현,이윤하
2024-10-03,19:00,신재범,최재림,김환희,전재현,이윤하
2024-10-04,19:30,김호영,강홍석,나하나,고창석,고은영
2024-10-05,14:00,김호영,서경수,김지우,심재현,이윤하
2024-10-05,19:00,이석훈,강홍석,김지우,심재현,이윤하
2024-10-06,14:00,김성규,서경수,나하나,전재현,고은영
2024-10-06,19:00,이석훈,박은태,나하나,전재현,고은영
2024-10-08,19:30,신재범,서경수,나하나,고창석,고은영
2024-10-09,14:00,김호영,강홍석,김환희,전재현,고은영
2024-10-09,19:00,이석훈,박은태,김환희,전재현,이윤하
2024-10-10,19:30,김성규,최재림,김지우,심재현,고은영
2024-10-11,19:30,신재범,박은태,김지우,심재현,고은영
2024-10-12,14:00,김호영,서경수,김환희,고창석,이윤하
2024-10-12,19:00,신재범,강홍석,김환희,전재현,이윤하
2024-10-13,14:00,김성규,최재림,나하나,심재현,고은영
2024-10-13,19:00,이석훈,최재림,나하나,심재현,고은영
2024-10-15,19:30,이석훈,최재림,김환희,전재현,이윤하
2024-10-16,14:30,김호영,박은태,김지우,고창석,고은영
2024-10-16,19:30,김호영,최재림,김지우,고창석,고은영
2024-10-17,19:30,김성규,최재림,나하나,심재현,이윤하
2024-10-18,19:30,이석훈,서경수,나하나,심재현,이윤하
2024-10-19,14:00,신재범,박은태,김지우,전재현,이윤하
2024-10-19,19:00,이석훈,서경수,김지우,전재현,이윤하
2024-10-20,14:00,김성규,박은태,나하나,심재현,고은영
2024-10-20,19:00,신재범,강홍석,나하나,심재현,고은영
2024-10-22,19:30,김성규,서경수,김지우,고창석,고은영
2024-10-23,14:30,신재범,박은태,김환희,전재현,이윤하
2024-10-23,19:30,이석훈,최재림,김환희,전재현,이윤하
2024-10-24,19:30,김성규,최재림,김지우,심재현,고은영
2024-10-25,19:30,신재범,서경수,김지우,고창석,고은영
2024-10-26,14:00,김호영,박은태,나하나,심재현,이윤하
2024-10-26,19:00,이석훈,강홍석,나하나,심재현,이윤하
2024-10-27,14:00,김호영,서경수,김지우,전재현,고은영
2024-10-27,19:00,신재범,강홍석,김지우,전재현,고은영
2024-10-29,19:30,이석훈,최재림,나하나,고창석,이윤하
2024-10-30,14:30,신재범,박은태,김지우,전재현,고은영
2024-10-30,19:30,김성규,강홍석,김지우,전재현,고은영
2024-10-31,19:30,이석훈,최재림,김환희,심재현,이윤하
2024-11-01,19:30,김성규,최재림,김환희,전재현,이윤하
2024-11-02,14:00,신재범,서경수,김지우,심재현,고은영
2024-11-02,19:00,김호영,강홍석,김지우,심재현,고은영
2024-11-03,14:00,김성규,서경수,나하나,전재현,이윤하
2024-11-03,19:00,신재범,박은태,나하나,고창석,이윤하
2024-11-05,19:30,김성규,최재림,나하나,고창석,이윤하
2024-11-06,14:30,이석훈,강홍석,김환희,전재현,고은영
2024-11-06,19:30,김호영,강홍석,김지우,전재현,고은영
2024-11-07,19:30,신재범,최재림,김지우,심재현,이윤하
2024-11-08,19:30,김호영,서경수,김환희,심재현,이윤하
2024-11-09,14:00,신재범,강홍석,나하나,전재현,고은영
2024-11-09,19:00,김성규,서경수,김지우,전재현,고은영
2024-11-10,14:00,김호영,최재림,김환희,고창석,이윤하
2024-11-10,19:00,이석훈,최재림,김지우,전재현,이윤하`;
const originalRows = originalCSV.split('\n').map(line => line.split(','));
const changes = {
  '2024-10-25|19:30':'박은태',
  '2024-10-27|14:00':'강홍석',
  '2024-11-02|14:00':'박은태',
  '2024-11-03|14:00':'박은태',
  '2024-11-08|19:30':'강홍석',
  '2024-11-09|19:00':'강홍석'
};
const find = (m, d, t) => PERFS.find(p => p.m === m && p.d === d && p.t === t);
const name = (p, role) => ACTORS[p.cast[role]].name;

test('sixth season contains exactly the 85 supplied Seoul performances and final casting', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.equal(WORK.run, '6연');
  assert.equal(WORK.venue, '블루스퀘어 신한카드홀');
  assert.deepEqual(WORK.period, { start:'2024-09-07', end:'2025-01-26' });
  assert.deepEqual(WORK.seoulPeriod, { start:'2024-09-07', end:'2024-11-10' });
  assert.equal(WORK.ticketing, '인터파크 단독');
  assert.deepEqual(RANGE, { min:{ y:2024, m:9 }, max:{ y:2025, m:1 } });
  assert.equal(PERFS.length, 85);
  assert.deepEqual([9,10,11].map(m => PERFS.filter(p => p.m === m).length), [31,40,14]);
  assert.equal(new Set(PERFS.map(key)).size, 85, 'matinee and evening must have separate keys');
  assert.equal(originalRows.filter(row => row[3] === '강홍석').length, 22);
  assert.equal(PERFS.filter(p => p.cast.lola === 'hong').length, 25);
  const roleIDs = ['charlie','lola','lauren','don','nicola'];
  for (const [date, time, ...originalCast] of originalRows) {
    const [y,m,d] = date.split('-').map(Number);
    const perf = find(m,d,time);
    assert(perf, date + ' ' + time);
    assert.equal(perf.y, y);
    assert.deepEqual(Object.keys(perf.cast), roleIDs);
    const finalCast = originalCast.slice();
    const replacement = changes[date + '|' + time];
    if (replacement) finalCast[1] = replacement;
    assert.deepEqual(roleIDs.map(role => name(perf, role)), finalCast, date + ' ' + time);
    assert.equal(perf.venue || WORK.venue, WORK.venue);
    for (const role of ROLES) assert(role.actors.includes(perf.cast[role.id]), role.id);
    if (replacement) {
      assert.deepEqual(perf.history, { role:'롤라', from:originalCast[1], to:replacement, when:'사용자 확인' });
    } else assert.equal(perf.history, undefined);
  }
});

test('all six changes preserve the original Lola without mislabelling November 9 matinee', () => {
  assert.equal(PERFS.filter(p => p.history).length, 6);
  assert.equal(PERFS.filter(p => p.history && p.cast.lola === 'hong').length, 3);
  assert.equal(name(find(9,12,'19:30'), 'charlie'), '이석훈');
  assert.equal(name(find(9,12,'19:30'), 'lola'), '강홍석');
  assert.equal(name(find(11,9,'14:00'), 'lola'), '강홍석');
  assert.equal(name(find(11,9,'19:00'), 'lola'), '강홍석');
  assert.equal(find(11,9,'14:00').history, undefined);
  for (const d of [3,9]) assert.deepEqual(PERFS.filter(p => p.m === 10 && p.d === d).map(p => p.t), ['14:00','19:00']);
  assert.deepEqual(PERFS.filter(p => p.m === 9 && p.d === 11).map(p => p.t), ['14:30','19:30']);
});

test('Blue Square geometry remains independent while verified regional maps are registered', () => {
  const original = read(fs.readFileSync('productions/elisabeth-2026-6th/data/seat-map.js', 'utf8'), '({ AISLE_W, SEAT_MAP })');
  const sixth = read(fs.readFileSync(base + 'seat-map.js', 'utf8'), '({ AISLE_W, SEAT_MAP, TOUR_SEAT_VENUES })');
  assert.equal(sixth.AISLE_W, original.AISLE_W);
  assert.equal(sixth.SEAT_MAP.venue, WORK.venue);
  const regularFloors = sixth.SEAT_MAP.floors.map(floor => ({
    ...floor, rows:floor.rows.filter(row => !row.r.startsWith('OP'))
  }));
  assert.deepEqual(regularFloors, original.SEAT_MAP.floors);
  assert.deepEqual(Object.keys(sixth.SEAT_MAP), ['venue','floors']);
  assert.deepEqual(Object.keys(sixth.TOUR_SEAT_VENUES).sort(), [
    '고양아람누리 아람극장','김해문화의전당 마루홀','부산 드림씨어터',
    '광주예술의전당 대극장','성남아트센터 오페라하우스','세종예술의전당 대공연장','계명아트센터'
  ].sort());
  assert.equal(sixth.TOUR_SEAT_VENUES['김해문화의전당 마루홀'].map.venue, '김해문화의전당 마루홀');
  assert.deepEqual(sixth.SEAT_MAP.floors.map(floor => floor.rows.length), [26,10,6]);
  for (const floor of sixth.SEAT_MAP.floors) {
    assert.deepEqual(Object.keys(floor).sort(), ['aisles','cols','id','label','rows']);
    for (const row of floor.rows) assert(Object.keys(row).every(k => ['r','L','C','C2','C3','R'].includes(k)));
  }
  const seventh = read(fs.readFileSync('productions/kinky-boots-2025-2026-7th/data/seat-map.js', 'utf8'), 'SEAT_MAP');
  assert.notEqual(sixth.SEAT_MAP.venue, seventh.venue);
  assert.notDeepEqual(sixth.SEAT_MAP.floors, seventh.floors);
});

test('Seoul OP rows contain exactly the 72 confirmed seats in three blocks, with gaps preserved', () => {
  const source = ['schedule.js','seat-map.js'].map(file => fs.readFileSync(base + file,'utf8')).join('\n');
  const result = read(source + '\n' + fs.readFileSync('data.js','utf8'), `(() => {
    const floor = floorById('1');
    return {
      rows:floor.rows.slice(0,4).map(row => ({
        r:row.r, cells:seatRowCells(floor,row),
        zones:['L','C','R'].map(zone => seatsAt(floor,zone,row).map(seat => Number(seat.no)))
      })),
      locations:['1-OP3-24','1-OP3-27'].map(id => ({ id, where:seatWhere(id), label:seatLabel(id) })),
      grid:floorGrid(floor)
    };
  })()`);
  const range = (start,end) => Array.from({ length:end-start+1 },(_,i) => start+i);
  const expected = [
    [[14,15],range(16,30),[34,35]],
    [range(12,15),range(16,31),range(34,37)],
    [range(10,15),range(16,32),range(34,39)]
  ];
  const rows = result.rows.slice(0,3);
  assert.deepEqual(result.rows.map(row => row.r),['OP1','OP2','OP3','1']);
  assert.deepEqual(rows.map(row => row.zones),expected);
  assert.deepEqual(rows.map(row => row.cells.length),[19,24,29]);
  assert.equal(rows.flatMap(row => row.cells).length,72);
  const aisleColumns = result.grid.labelGc.slice(1,-1).flatMap(gc => [gc,gc+1,gc+2]);
  for (const [i,row] of rows.entries()) {
    assert.deepEqual(row.cells.map(cell => cell.id),expected[i].flat().map(no => `1-${row.r}-${no}`));
    assert.equal(new Set(row.cells.map(cell => cell.gc)).size,row.cells.length);
    for (const cell of row.cells) assert(!aisleColumns.includes(cell.gc),'OP seats stay out of both aisles');
  }
  for (const { id,where,label } of result.locations) {
    assert(rows[2].cells.some(cell => cell.id === id),id);
    assert.deepEqual(where,{ fid:'1',rlab:'OP3',zone:'C' });
    assert.equal(label,`1층 OP3열 ${id.split('-')[2]}번`);
  }
});
