const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');

test('seventh-season Jeonju uses every official Moak Hall seat and workbook position', () => {
  const base = 'productions/kinky-boots-2025-2026-7th/data/';
  const scripts = ['venues/seat-maps.js', base+'schedule.js', base+'seat-map.js', 'data.js'];
  const api = vm.runInNewContext(
    scripts.map(path => fs.readFileSync(path,'utf8')).join('\n') +
    '\n({VENUE_SEAT_MAPS,seatMapForVenue,seatChoiceRows,seatRowCells,seatLabel})'
  );
  const venue = '한국소리문화의전당 모악당';
  const map = api.seatMapForVenue(venue);
  assert.equal(map, api.VENUE_SEAT_MAPS.JJO);
  const {floors} = require('../sources/venues/seatmaps/jeonju/inventory.json');
  const firstWorkbookRow = [12,38,54];
  assert.deepEqual(floors.map(floor => floor.seats.length), [1072,574,390]);
  for (const [index, {id, seats}] of floors.entries()) {
    const floor = map.floors.find(floor => floor.id === id);
    const expected = seats.map(({zone,number,sourceRow,sourceColumn}) =>
      `TV:JJO:${id}:${zone}:1:${number}|${sourceRow-firstWorkbookRow[index]+1}|${sourceColumn}`);
    const actual = Array.from(floor.rows.flatMap(row =>
      api.seatRowCells(floor,row).map(seat => `${seat.id}|${row.r}|${seat.gc}`)));
    assert.deepEqual(actual.sort(), expected.sort());
    const choices = Array.from(api.seatChoiceRows(floor).flatMap(row => row.seats.map(seat => seat.id)));
    assert.deepEqual(choices.sort(), expected.map(seat => seat.split('|')[0]).sort());
    for (const {zone,number,wheelchair} of seats) {
      assert.equal(api.seatLabel(`TV:JJO:${id}:${zone}:1:${number}`,map),
        `${venue} ${id}층 ${zone}블록 ${number}번${wheelchair ? ' 휠체어석' : ''}`);
    }
    assert(!choices.includes('TV:JJO:2:E:1:43'));
  }
});
