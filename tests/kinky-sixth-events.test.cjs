const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');
const source = fs.readFileSync('productions/kinky-boots-2024-2025-6th/data/schedule.js','utf8');
const {WORK,PERFS:allPerfs} = vm.runInNewContext(source+'\n({WORK,PERFS})');
const PERFS = allPerfs.filter(perf=>(perf.venue||WORK.venue)===WORK.venue);
const key = perf => [perf.y,perf.m,perf.d,perf.t].join('|');
const plain = value => JSON.parse(JSON.stringify(value));

test('Hong opening greeting uses existing multi-event records without inventing other actor events',()=>{
  const opening = PERFS.find(perf=>key(perf)==='2024|9|7|14:00');
  assert.equal(WORK.period.start,'2024-09-07');
  assert.equal(PERFS[0],opening);
  assert.equal(opening.cast.lola,'hong');
  assert.deepEqual(plain(opening.events.map(event=>event.label)),['첫공','무대인사']);
  assert.ok(opening.events.every(event=>event.verified));
  const firstFor = actor => key(PERFS.find(perf=>Object.values(perf.cast).includes(actor)));
  for(const [actor,expected] of [
    ['hong','2024|9|7|14:00'],['seokhoon','2024|9|7|19:00'],
    ['jaebeom','2024|9|8|14:00'],['sungkyu','2024|9|8|19:00'],
    ['euntae','2024|9|11|19:30'],['jaerim','2024|10|1|19:30'],['jiwoo','2024|10|1|19:30']
  ])assert.equal(firstFor(actor),expected);
  assert.deepEqual(plain(PERFS.filter(perf=>(perf.events||[]).some(event=>/첫공/.test(event.label))).map(key)),[key(opening)]);
});

test('sixth opening uses the existing full/short responsive label and keeps both modal events',()=>{
  const view=fs.readFileSync('themes/kinky-boots-2024-2025-6th-lola/scheduletab/view.js','utf8');
  const context=vm.createContext({ASSETS:''});
  vm.runInContext(view.slice(view.indexOf('  function calendarCellHTML('),view.indexOf('  function entryHTML(')),context);
  const opening=PERFS[0];
  const html=context.calendarCellHTML({day:7,items:[opening],times:[opening.t],eventText:'첫공',eventCount:2});
  assert.match(html,/<span class="full">첫공 \+1<\/span><span class="short">첫공<\/span>/);
  assert.deepEqual(plain(opening.events.map(event=>event.label)),['첫공','무대인사']);
});

test('HAPPY KINKY WEEK adds only four events to existing rounds and leaves casting totals intact',()=>{
  const curtain = PERFS.filter(perf=>(perf.events||[]).some(event=>event.label==='커튼콜데이'));
  assert.deepEqual(plain(curtain.map(key)),[
    '2024|9|17|14:00','2024|9|17|19:00','2024|9|18|14:00','2024|9|18|19:00'
  ]);
  assert.ok(curtain.every(perf=>perf.events.every(event=>event.verified)));
  assert.equal(PERFS.length,85);
  assert.deepEqual([9,10,11].map(month=>PERFS.filter(perf=>perf.m===month).length),[31,40,14]);
  assert.equal(new Set(PERFS.map(key)).size,85);
  assert.equal(PERFS.filter(perf=>perf.cast.lola==='hong').length,25);
  assert.equal(PERFS.filter(perf=>perf.history).length,6);
  assert.equal(PERFS.filter(perf=>(perf.history?.from||perf.cast.lola)==='hong').length,22);
});
