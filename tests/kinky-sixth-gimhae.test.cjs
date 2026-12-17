const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync('productions/kinky-boots-2024-2025-6th/data/schedule.js','utf8');
const { WORK, ACTORS, ROLES, PERFS } = vm.runInNewContext(source + '\n({ WORK, ACTORS, ROLES, PERFS })');
const plain = value => JSON.parse(JSON.stringify(value));
const key = p => [p.y,p.m,p.d,p.t].join('|');
const gimhae = PERFS.filter(p => p.venue === '김해문화의전당 마루홀');
const csv = `2024-12-14,14:00,신재범,최재림,김환희,고창석,이윤하
2024-12-14,19:00,김호영,최재림,나하나,고창석,이윤하
2024-12-15,14:00,신재범,강홍석,김지우,전재현,고은영
2024-12-15,19:00,김호영,강홍석,김지우,전재현,고은영`;

test('Gimhae preserves all four confirmed final casts and distinct performance keys', () => {
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.deepEqual(plain(WORK.gimhaePeriod), { start:'2024-12-14', end:'2024-12-15' });
  assert.equal(gimhae.length, 4);
  assert.equal(gimhae.filter(p => p.cast.lola === 'hong').length, 2);
  assert.equal(new Set(PERFS.map(key)).size, PERFS.length);
  assert.deepEqual(plain(gimhae.map(p => [
    `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`, p.t,
    ...ROLES.map(role => ACTORS[p.cast[role.id]].name)
  ].join(','))), csv.split('\n'));
  for (const p of gimhae) {
    assert.equal(p.region, '김해');
    for (const role of ROLES) assert(role.actors.includes(p.cast[role.id]));
  }
});

test('Gimhae retains only its two user-confirmed Lola changes', () => {
  const changes = {
    '2024|12|14|14:00': { role:'롤라', from:'강홍석', to:'최재림', when:'사용자 확인' },
    '2024|12|15|19:00': { role:'롤라', from:'서경수', to:'강홍석', when:'사용자 확인' }
  };
  assert.equal(gimhae.filter(p => p.history).length, 2);
  for (const p of gimhae) assert.deepEqual(plain(p.history || null), changes[key(p)] || null);
});
