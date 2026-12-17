const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync('productions/kinky-boots-2024-2025-6th/data/schedule.js','utf8');
const { WORK, ACTORS, ROLES, PERFS } = vm.runInNewContext(source + '\n({ WORK, ACTORS, ROLES, PERFS })');
const plain = value => JSON.parse(JSON.stringify(value));
const key = p => [p.y,p.m,p.d,p.t].join('|');
const gwangju = PERFS.filter(p => p.venue === '광주예술의전당 대극장');
const csv = `2024-12-07,14:00,김호영,강홍석,김지우,전재현,고은영
2024-12-07,19:00,신재범,강홍석,김지우,전재현,고은영
2024-12-08,14:00,김호영,강홍석,나하나,고창석,이윤하
2024-12-08,19:00,신재범,강홍석,김환희,고창석,이윤하`;

test('Gwangju preserves all four confirmed final casts and only the two evening changes', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.gwangjuPeriod), { start:'2024-12-07', end:'2024-12-08' });
  assert.equal(gwangju.length, 4);
  assert.equal(gwangju.filter(p => p.cast.lola === 'hong').length, 4);
  assert.equal(gwangju.filter(p => p.history).length, 2);
  assert.deepEqual(plain(gwangju.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`, p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))), csv.split('\n'));
  for (const p of gwangju) {
    assert.equal(p.region, '광주');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
    assert.deepEqual(plain(p.history || null), p.t === '19:00'
      ? { role:'롤라', from:'서경수', to:'강홍석', when:'사용자 확인' }
      : null);
  }
});

test('all eight cities have distinct performance keys and retain their confirmed totals', () => {
  assert.equal(PERFS.length, 125);
  assert.equal(new Set(PERFS.map(key)).size, 125);
  const counts = venue => {
    const perfs = PERFS.filter(p => (p.venue || WORK.venue) === venue);
    return [perfs.length, perfs.filter(p => p.cast.lola === 'hong').length, perfs.filter(p => p.history).length];
  };
  assert.deepEqual(counts(WORK.venue), [85,25,6]);
  assert.deepEqual(counts('부산 드림씨어터'), [8,5,5]);
  assert.deepEqual(counts('광주예술의전당 대극장'), [4,4,2]);
  assert.deepEqual(counts('김해문화의전당 마루홀'), [4,2,2]);
  assert.deepEqual(counts('성남아트센터 오페라하우스'), [4,4,3]);
  assert.deepEqual(counts('고양아람누리 아람극장'), [4,2,2]);
  assert.deepEqual(counts('세종예술의전당 대공연장'), [4,1,0]);
  assert.deepEqual(counts('계명아트센터'), [12,4,0]);
});
