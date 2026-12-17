const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const base = 'productions/kinky-boots-2024-2025-6th/data/';
const source = fs.readFileSync('venues/seat-maps.js','utf8') + '\n' + ['schedule.js','seat-map.js'].map(file => fs.readFileSync(base + file,'utf8')).join('\n') + '\n' + fs.readFileSync('data.js','utf8');
const { WORK, ACTORS, ROLES, PERFS, perfKey, isHongPerf, seatMapForVenue } = vm.runInNewContext(source + '\n({ WORK, ACTORS, ROLES, PERFS, perfKey, isHongPerf, seatMapForVenue })');
const plain = value => JSON.parse(JSON.stringify(value));
const venue = '계명아트센터';
const daegu = PERFS.filter(p => p.venue === venue);
const csv = `2025-01-11,14:00,신재범,강홍석,김환희,전재현,고은영
2025-01-11,19:00,김호영,서경수,김환희,전재현,고은영
2025-01-12,14:00,신재범,강홍석,나하나,고창석,이윤하
2025-01-12,19:00,김호영,최재림,김지우,고창석,이윤하
2025-01-17,19:30,신재범,서경수,김지우,전재현,고은영
2025-01-18,14:00,김호영,최재림,김환희,전재현,고은영
2025-01-18,19:00,신재범,최재림,김환희,전재현,고은영
2025-01-19,14:00,김호영,강홍석,나하나,고창석,이윤하
2025-01-19,19:00,신재범,서경수,나하나,고창석,이윤하
2025-01-25,14:00,김호영,최재림,김지우,전재현,고은영
2025-01-25,19:00,신재범,강홍석,김지우,전재현,이윤하
2025-01-26,14:00,김호영,서경수,나하나,고창석,이윤하`;

test('Daegu preserves all twelve supplied casts, dates and its official ticket product', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.daeguPeriod), { start:'2025-01-11', end:'2025-01-26' });
  assert.equal(daegu.length, 12);
  assert.equal(PERFS.length - daegu.length, 113);
  assert.equal(new Set(PERFS.map(perfKey)).size, PERFS.length);
  assert.deepEqual(plain(daegu.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))),csv.split('\n'));
  for (const p of daegu) {
    assert.equal(p.region, '대구');
    assert.equal(p.detailUrl, 'https://nol.yanolja.com/ticket/products/24016393');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
});

test('Daegu actor totals and Hong-only results follow final casts without invented performances', () => {
  const counts = {
    charlie:{ '신재범':6, '김호영':6 },
    lola:{ '강홍석':4, '서경수':4, '최재림':4 },
    lauren:{ '김환희':4, '나하나':4, '김지우':4 },
    don:{ '전재현':7, '고창석':5 },
    nicola:{ '고은영':6, '이윤하':6 }
  };
  for (const [role,expected] of Object.entries(counts)) {
    const actual = {};
    for (const p of daegu) {
      const name = ACTORS[p.cast[role]].name;
      actual[name] = (actual[name] || 0) + 1;
    }
    assert.deepEqual(actual,expected,role);
  }
  assert.deepEqual(plain(daegu.filter(isHongPerf).map(perfKey)), [
    '2025|1|11|14:00','2025|1|12|14:00','2025|1|19|14:00','2025|1|25|19:00'
  ]);
  assert.deepEqual(plain(daegu.filter(p => p.d === 17).map(p => p.t)), ['19:30']);
  assert.deepEqual(plain(daegu.filter(p => p.d === 26).map(p => p.t)), ['14:00']);
  assert.equal(daegu.filter(p => [13,14,15,16,20,21,22,23,24].includes(p.d)).length, 0);
});

test('Daegu retains final casting without invented histories or events and resolves its venue map', () => {
  for (const p of daegu) {
    assert.equal(p.history, undefined);
    assert.equal(p.events, undefined);
  }
  assert.equal(seatMapForVenue(venue).venue, venue);
});
