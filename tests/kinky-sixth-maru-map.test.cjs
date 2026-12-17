const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

function load(production) {
  const source = fs.readFileSync('venues/seat-maps.js','utf8') + '\n' + ['schedule.js','seat-map.js'].map(file =>
    fs.readFileSync(`productions/${production}/data/${file}`,'utf8')
  ).join('\n') + '\n' + fs.readFileSync('data.js','utf8');
  return vm.runInNewContext(source + '\n({ SEAT_MAP, AISLE_W, seatMapForVenue, floorById, seatsInRow, seatRowCells, floorGrid, seatChoiceRows, seatLabel })');
}
const api = load('kinky-boots-2024-2025-6th');
const venue = '김해문화의전당 마루홀';
const map = api.seatMapForVenue(venue);
const plain = value => JSON.parse(JSON.stringify(value));
const range = n => Array.from({ length:n },(_,i) => i + 1);
const tuple = (floor,seat) => [floor,seat.zone,seat.row,seat.label].join('|');

// Independent transcription of the official plans documented in sources/.../maru/README.md.
const alternating = [10,11,10,11,10,11];
const expected = [
  {
    A:Array(21).fill(10), B:Array.from({ length:20 },(_,i) => i % 2 ? 11 : 10), C:Array(21).fill(10),
    'O-A':[5,6,7,8], 'O-B':[10,11,10,11], 'O-C':[5,6,7,8],
    boxes:[8,6,6,9,9,6,6,8]
  },
  {
    A:[8,9,8,7,7,4,2], B:[5,6,6,7,7,8,6], C:alternating,
    D:[5,6,6,7,7,8,6], E:[8,9,8,7,7,4,2], boxes:[7,6,6,3,3,6,6,7]
  },
  {
    A:[6,7,7,4,4,3], B:[6,7,7,8,8,9], C:alternating,
    D:[6,7,7,8,8,9], E:[6,7,7,4,4,3], boxes:[7,6,6,6,6,6,6,7]
  }
];
const physical = floor => floor.rows.flatMap(row => api.seatRowCells(floor,row));

test('Maru numbered inventory matches every official zone, row and number, including all 94 OP seats', () => {
  assert(map, 'Gimhae must resolve to its own registered map');
  assert.notEqual(map, api.SEAT_MAP);
  assert.equal(map.venue, venue);
  assert.deepEqual(plain(map.floors.map(floor => floor.id)), ['1','2','3']);
  assert.deepEqual(plain(map.floors.map(floor => physical(floor).length)), [782,287,265]);
  assert.equal(map.floors.flatMap(physical).length, 1334);
  for (const [index,floor] of map.floors.entries()) {
    const wanted = [];
    for (const [zone,counts] of Object.entries(expected[index])) {
      if (zone === 'boxes') {
        counts.forEach((count,box) => range(count).forEach(number =>
          wanted.push([floor.id,`BOX${box + 1}`,'',number].join('|'))
        ));
      } else counts.forEach((count,row) => range(count).forEach(number =>
        wanted.push([floor.id,zone,row + 1,number].join('|'))
      ));
    }
    const actual = floor.rows.flatMap(row => api.seatsInRow(floor,row).map(seat => tuple(floor.id,seat)));
    assert.deepEqual(plain(actual.sort()), wanted.sort(), floor.label + ' official numbered inventory');
  }
});

test('Maru physical IDs, official tuples and columns are unique and avoid the rendered aisles', () => {
  const ids = [];
  const tuples = [];
  for (const floor of map.floors) {
    assert.equal(new Set(floor.rows.map(row => row.r)).size, floor.rows.length);
    const grid = api.floorGrid(floor);
    const aisles = new Set(grid.labelGc.slice(1,-1).flatMap(col => range(api.AISLE_W).map(n => col + n - 1)));
    for (const col of floor.spacerCols || []) aisles.add(col);
    for (const row of floor.rows) {
      const cells = api.seatRowCells(floor,row);
      assert.equal(new Set(cells.map(cell => cell.gc)).size, cells.length, floor.id + '/' + row.r);
      for (const cell of cells) {
        ids.push(cell.id);
        assert(Number.isInteger(cell.gc) && cell.gc > 0 && cell.gc <= floor.cols, cell.id);
        assert(!aisles.has(cell.gc), cell.id + ' must stay out of the aisle');
      }
      for (const seat of api.seatsInRow(floor,row)) tuples.push(tuple(floor.id,seat));
      const occupied = new Set(cells.map(cell => cell.gc));
      for (const header of row.headers || []) for (let col = header.col; col < header.col + header.span; col++) {
        assert(!occupied.has(col), 'zone labels must use empty cells');
      }
    }
  }
  assert.equal(ids.length, 1334);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(tuples).size, tuples.length);
  const first = map.floors[0];
  for (let number = 2; number <= 21; number++) {
    const current = first.rows.findIndex(row => row.r === String(number));
    const previous = first.rows.findIndex(row => row.r === String(number - 1));
    assert.equal(current - previous, number === 9 ? 2 : 1, 'only the official 8/9 cross aisle separates main rows');
  }
});

test('Maru wheelchair icons remain unnumbered positions outside selectable seat inventory', () => {
  assert.deepEqual(plain(map.floors.map(floor => floor.rows.reduce((n,row) => n + (row.accessible?.length || 0),0))), [10,5,0]);
  for (const floor of map.floors) for (const row of floor.rows) {
    const numbered = new Set(api.seatRowCells(floor,row).map(cell => cell.gc));
    for (const col of row.accessible || []) {
      assert.equal(typeof col, 'number');
      assert(Number.isInteger(col) && col > 0 && col <= floor.cols);
      assert(!numbered.has(col), 'an unnumbered wheelchair icon must not become a numbered seat');
    }
  }
});

test('every Maru seat is selectable exactly once and round-trips its official OP, BOX or regular label', () => {
  for (const floor of map.floors) {
    const rendered = new Map(floor.rows.flatMap(row => api.seatRowCells(floor,row).map(cell => [cell.id,cell])));
    const official = new Map(floor.rows.flatMap(row => api.seatsInRow(floor,row).map(seat => [
      `${floor.id}-${row.r}-${seat.no}`,seat
    ])));
    const choices = api.seatChoiceRows(floor);
    const ids = [];
    for (const choice of choices) for (const option of choice.seats) {
      const seat = official.get(option.id);
      assert(seat, option.id);
      ids.push(option.id);
      assert.equal(option.no, option.id);
      assert.equal(choice.r, seat.zone + '|' + seat.row);
      assert.equal(option.label, seat.label);
      assert.equal(rendered.get(option.id).no, option.label);
      assert.equal(api.seatLabel(option.id,map),
        `${venue} ${floor.label} ${seat.zone}${seat.row ? `구역 ${seat.row}열` : ''} ${seat.label}번`);
    }
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.sort(), [...rendered.keys()].sort());
  }
});

test('default Seoul geometry retains its 72 OP seats and other seasons cannot resolve Maru', () => {
  assert.equal(api.seatMapForVenue(api.SEAT_MAP.venue), api.SEAT_MAP);
  assert.equal(api.floorById('1'), api.SEAT_MAP.floors[0]);
  assert.equal(api.floorById('1',map), map.floors[0]);
  const op = api.SEAT_MAP.floors[0].rows.filter(row => row.r.startsWith('OP'));
  assert.deepEqual(plain(op.map(row => row.r)), ['OP1','OP2','OP3']);
  assert.deepEqual(plain(op.map(row => api.seatsInRow(api.SEAT_MAP.floors[0],row).length)), [19,24,29]);
  assert.deepEqual(plain(op.map(row => api.seatRowCells(api.SEAT_MAP.floors[0],row).map(cell => cell.id))), [
    [14,15,...range(15).map(n => n + 15),34,35].map(n => `1-OP1-${n}`),
    [...range(4).map(n => n + 11),...range(16).map(n => n + 15),...range(4).map(n => n + 33)].map(n => `1-OP2-${n}`),
    [...range(6).map(n => n + 9),...range(17).map(n => n + 15),...range(6).map(n => n + 33)].map(n => `1-OP3-${n}`)
  ]);
  const seventh = load('kinky-boots-2025-2026-7th');
  assert.equal(seventh.seatMapForVenue(venue), null);
  assert.equal(api.seatMapForVenue('부산 드림씨어터').venue, '부산 드림씨어터');
  assert.equal(api.seatMapForVenue('광주예술의전당 대극장').venue, '광주예술의전당 대극장');
});
