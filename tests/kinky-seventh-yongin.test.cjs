const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const read = path => fs.readFileSync(path, 'utf8');
const files = [
  'venues/seat-maps.js',
  'productions/kinky-boots-2025-2026-7th/data/schedule.js',
  'productions/kinky-boots-2025-2026-7th/data/seat-map.js',
  'data.js'
];
const api = vm.runInNewContext(files.map(read).join('\n') +
  '\n({ venueSeatMap, seatMapForVenue, seatRowCells, seatChoiceRows, seatLabel })');
const official = JSON.parse(read('sources/venues/seatmaps/yongin/official-cells.json'));
const venue = '용인포은아트홀';

test('the seventh season uses all 1525 official Yongin seat numbers and positions', () => {
  const map = api.seatMapForVenue(venue);
  assert.equal(map, api.venueSeatMap('YIN'));
  const actual = new Map();
  const choices = new Set();
  for (const floor of map.floors) {
    for (const row of floor.rows) {
      const cells = api.seatRowCells(floor, row);
      assert.equal(new Set(cells.map(cell => cell.gc)).size, cells.length, row.r);
      for (const cell of cells) {
        assert(!actual.has(cell.id), cell.id);
        actual.set(cell.id, cell.gc);
      }
    }
    for (const row of api.seatChoiceRows(floor)) {
      for (const seat of row.seats) {
        assert(!choices.has(seat.id), seat.id);
        choices.add(seat.id);
      }
    }
  }
  assert.equal(actual.size, 1525);
  assert.equal(choices.size, 1525);
  for (const [cell, floor, zone, row, number, col] of official) {
    const id = `TV:YIN:${floor}:${zone}:${row || 1}:${number}`;
    assert.equal(actual.get(id), col, cell);
    assert(choices.has(id), cell);
  }
  assert.match(api.seatLabel('TV:YIN:2:WC:1:16', map), /2층 휠체어석 장16$/);
  for (const id of ['TV:YIN:1:OP:2:25', 'TV:YIN:1:B:25:1', 'TV:YIN:2:L1:4:1', 'TV:YIN:2:D:7:1']) {
    assert(!choices.has(id), id);
  }
});

test('Yongin orchestra pit is independently controlled by the season', () => {
  const map = api.seatMapForVenue(venue);
  const seats = map.floors[0].rows.flatMap(row => row.seats);
  assert.equal(seats.filter(seat => seat.op).length, 74);
  const filtered = api.venueSeatMap('YIN', false);
  assert.equal(filtered.floors[0].rows.flatMap(row => row.seats).length, 1065 + 10);
  assert.equal(filtered.floors[0].rows.find(row => row.r === '1'), map.floors[0].rows.find(row => row.r === '1'));
});
