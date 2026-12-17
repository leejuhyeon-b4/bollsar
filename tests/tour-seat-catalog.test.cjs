const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {test}=require('node:test');
const read=path=>fs.readFileSync(path,'utf8').replace(/^\uFEFF/,'');
const json=path=>JSON.parse(read('sources/venues/seatmaps/'+path));
const plain=value=>JSON.parse(JSON.stringify(value));
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const shared=read('venues/seat-maps.js');
function load(id){return vm.runInNewContext(shared+'\n'+['schedule.js','seat-map.js'].map(file=>read(`productions/${id}/data/${file}`)).join('\n')+'\n'+read('data.js')+'\n({VENUE_SEAT_MAPS,venueSeatMap,SEAT_MAP,TOUR_SEAT_VENUES:typeof TOUR_SEAT_VENUES === "undefined" ? {} : TOUR_SEAT_VENUES,seatMapForVenue,seatRowCells,seatChoiceRows,seatChoiceZones,seatChoiceFields,seatChoiceSeats,seatLabel,floorGrid,AISLE_W})');}
const sixth=load('kinky-boots-2024-2025-6th');
const seventh=load('kinky-boots-2025-2026-7th');

test('the shared picker groups every registered venue floor without changing selectable seat IDs', () => {
  for (const api of [sixth, seventh, load('elisabeth-2026-6th')]) {
    const maps = new Set([api.SEAT_MAP, ...Object.values(api.VENUE_SEAT_MAPS),
      ...Object.values(api.TOUR_SEAT_VENUES).map(venue => venue.map).filter(Boolean)]);
    for (const map of maps) for (const floor of map.floors) {
      const zones = api.seatChoiceZones(floor);
      const legacy = api.seatChoiceRows(floor).flatMap(row => row.seats.map(seat => seat.id)).sort();
      const reachable = zones.flatMap(zone => zone.rows.flatMap(row =>
        api.seatChoiceSeats(floor, zone.zone, row.rowName ? row.r : '').map(seat => seat.id))).sort();
      assert.deepEqual(reachable, legacy, `${map.venue} ${floor.id}`);
      assert.equal(new Set(reachable).size, reachable.length);
      for (const zone of zones) {
        const selected = zone.rows[0];
        const firstSeat = selected.seats[0].id;
        const html = api.seatChoiceFields(map, 's', {floor:floor.id, zone:zone.zone, row:selected.r, seat:firstSeat});
        assert.equal(html.includes('class="js-sz"'), zones.length > 1);
        assert.equal(html.includes('class="js-sr"'), Boolean(selected.rowName));
        assert(html.includes(`value="${firstSeat}" selected`));
        for (const other of zones.filter(other => other !== zone)) {
          assert(!html.includes(`value="${other.rows[0].seats[0].id}"`));
        }
      }
    }
  }
});

test('Seongnam selects floor, zone and row in order, while rowless blocks offer only actual numbers', () => {
  const seongnam = sixth.VENUE_SEAT_MAPS.SNM;
  const floor = sixth.seatChoiceFields(seongnam, 's', {floor:'1'});
  assert.match(floor, /value="A">A구역/);
  assert.doesNotMatch(floor, /발코니석|value="A\|1"|value="TV:/);
  const zone = sixth.seatChoiceFields(seongnam, 's', {floor:'1', zone:'A'});
  assert.match(zone, /value="A\|1">1열/);
  assert.doesNotMatch(zone, /value="B\|1"|value="TV:/);
  const row = sixth.seatChoiceFields(seongnam, 's', {floor:'1', zone:'A', row:'A|1'});
  assert.match(row, /value="TV:SNM:1:A:1:6"/);
  assert.doesNotMatch(row, /value="TV:SNM:1:A:1:5"|value="TV:SNM:1:B:/);
  const jeonju = seventh.VENUE_SEAT_MAPS.JJO;
  const block = seventh.seatChoiceFields(jeonju, 'n', {floor:'2', zone:'E'}, {defaults:true});
  assert.match(block, /value="E" selected>E블록/);
  assert.doesNotMatch(block, /class="js-nr"|value="TV:JJO:2:E:1:43"/);
});
const tuple=(code,floor,zone,row,no)=>`TV:${code}:${floor}:${zone}:${row || 1}:${no}`;
const expected={BSN:[],GWJ:[],SNM:[],DGU:[],YSU:[]};
for(const floor of json('yeosu/inventory.json').floors)for(const s of floor.seats)expected.YSU.push(tuple('YSU',floor.id,s.zone,s.row,s.number));
for(const floor of json('busan/inventory.json').floors)for(const s of floor.seats)expected.BSN.push(tuple('BSN',floor.id,s.zone,s.row,s.no));
const gwj=json('gwangju/inventory.json');
for(const s of gwj.numbered)expected.GWJ.push(tuple('GWJ',s.floor,s.zone,s.row,s.number));
for(const s of gwj.wheelchairs)expected.GWJ.push(tuple('GWJ','1','WC',1,Number(s.label.slice(1))));
const snm=json('seongnam/ranges.json');
for(const floor of snm.floors){
  for(const spec of floor.ranges)for(const zone of spec.zones||[spec.zone])for(const row of spec.rows||[spec.rowSentinel])for(const no of range(...spec.numbers))expected.SNM.push(tuple('SNM',floor.id,zone,row,no));
  if(floor.specialSeats)for(const no of range(...floor.specialSeats.numbers))expected.SNM.push(tuple('SNM',floor.id,'WC',1,no));
}
const dgu=json('daegu/ranges.json');
for(const floors of [dgu.selectableZoneRanges,dgu.sourceOnlyZoneRanges])for(const [floor,zones]of Object.entries(floors))for(const [zone,rows]of Object.entries(zones))for(const [row,spec]of Object.entries(rows))for(const no of range(...spec))expected.DGU.push(tuple('DGU',floor,zone,row,no));
const cells=(api,map)=>map.floors.flatMap(f=>f.rows.flatMap(r=>api.seatRowCells(f,r)));

test('one physical catalog exactly matches every independently transcribed numbered tour seat',()=>{
  for(const [code,ids]of Object.entries(expected)){
    const map=sixth.VENUE_SEAT_MAPS[code];
    const actual=plain(cells(sixth,map).map(s=>s.id));
    assert.deepEqual(actual.sort(),ids.toSorted(),code+' official numbered inventory');
    assert.equal(new Set(actual).size,actual.length,code+' unique stored TV IDs');
  }
  assert.deepEqual(Object.fromEntries(Object.keys(expected).map(code=>[code,cells(sixth,sixth.VENUE_SEAT_MAPS[code]).length])),{BSN:1706,GWJ:1517,SNM:1756,DGU:1935,YSU:1021});
});

test('every actual tour seat is selectable, labeled and placed off the aisles, with no phantom options',()=>{
  for(const code of Object.keys(expected))for(const floor of sixth.VENUE_SEAT_MAPS[code].floors){
    const map=sixth.VENUE_SEAT_MAPS[code],choices=sixth.seatChoiceRows(floor),ids=choices.flatMap(row=>row.seats.map(s=>s.id));
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(plain(ids).sort(),plain(floor.rows.flatMap(row=>sixth.seatRowCells(floor,row).map(s=>s.id))).sort());
    const grid=sixth.floorGrid(floor),aisles=new Set(grid.labelGc.slice(1,-1).flatMap(col=>range(col,col+sixth.AISLE_W-1)).concat(floor.spacerCols||[]));
    for(const row of floor.rows){
      const rowCells=sixth.seatRowCells(floor,row),occupied=new Set(rowCells.map(s=>s.gc));
      assert.equal(occupied.size,rowCells.length,code+'/'+floor.id+'/'+row.r);
      for(const cell of rowCells){
        assert(Number.isInteger(cell.gc)&&cell.gc>0&&cell.gc<=floor.cols);
        assert(!aisles.has(cell.gc),cell.id+' aisle collision');
        const title=sixth.seatLabel(cell.id,map);
        assert(title?.startsWith(map.venue),cell.id+' official venue label');
        assert(!/undefined|NaN/.test(title));
      }
      for(const header of row.headers||[])for(const col of range(header.col,header.col+header.span-1))assert(!occupied.has(col));
    }
  }
});

test('both Kinky seasons reference the same theater IDs and include the documented Daegu pit seats',()=>{
  const names={BSN:'부산 드림씨어터',GWJ:'광주예술의전당 대극장',SNM:'성남아트센터 오페라하우스',DGU:'계명아트센터'};
  for(const [code,venue]of Object.entries(names)){
    for(const api of [sixth,seventh]){
      assert.equal(api.TOUR_SEAT_VENUES[venue].code,code);
      assert.equal(api.seatMapForVenue(venue),api.TOUR_SEAT_VENUES[venue].map);
    }
    assert.equal(sixth.seatMapForVenue(venue),sixth.VENUE_SEAT_MAPS[code]);
    assert.equal(seventh.seatMapForVenue(venue),seventh.VENUE_SEAT_MAPS[code]);
  }
  const a=cells(sixth,sixth.seatMapForVenue(names.DGU)).map(s=>s.id);
  assert.equal(a.length,1935);
  const pit=(api)=>cells(api,api.seatMapForVenue(names.DGU)).filter(s=>s.id.includes(':O:')).map(s=>s.id);
  const expectedPit=[25,27,29,31].flatMap((last,i)=>range(1,last).map(n=>`TV:DGU:1:O:${i+1}:${n}`));
  assert.deepEqual(plain(pit(sixth)),expectedPit);
  assert.deepEqual(plain(pit(seventh)),expectedPit);
  assert.equal(sixth.venueSeatMap('DGU',false).floors[0].rows.find(r=>r.r==='1').seats,sixth.VENUE_SEAT_MAPS.DGU.floors[0].rows.find(r=>r.r==='1').seats);
});

test('official cross aisles split rows without adding any numbered seats',()=>{
  for(const [code,fid,before,after]of [['BSN','1','11','12'],['BSN','2','7','8'],['SNM','1','16','17'],['SNM','2','5','6'],['SNM','2','8','9'],['DGU','1','11','12'],['YSU','1','13','14'],['YSU','2','4','5']]){
    const rows=sixth.VENUE_SEAT_MAPS[code].floors.find(f=>f.id===fid).rows;
    const first=rows.findIndex(r=>r.r===before),last=rows.findIndex(r=>r.r===after);
    assert.equal(last-first,2,code+' '+fid+'F '+before+'/'+after);
    assert.equal(rows[first+1].seats.length,0);
  }
});

test('all scheduled theaters in both seasons resolve to a shared numbered map',()=>{
  for(const [season,api] of [['2024-2025-6th',sixth],['2025-2026-7th',seventh]]){
    const {PERFS,WORK}=vm.runInNewContext(read(`productions/kinky-boots-${season}/data/schedule.js`)+'\n({PERFS,WORK})');
    for(const venue of new Set(PERFS.map(p=>p.venue||WORK.venue))){
      const map=api.seatMapForVenue(venue);
      assert(map?.floors.some(floor=>api.seatChoiceRows(floor).some(row=>row.seats.length)),`${season} ${venue}`);
      if(map!==api.SEAT_MAP) assert.equal(map,api.TOUR_SEAT_VENUES[venue].map);
    }
  }
  const yeosu=seventh.VENUE_SEAT_MAPS.YSU;
  assert.equal(cells(seventh,yeosu).filter(s=>s.id.match(/^TV:YSU:1:O[ABC]:/)).length,73);
  assert.equal(cells(seventh,yeosu).some(s=>s.id==='TV:YSU:1:B:19:3'),false);
});

test('confirmed corrections exclude fake boundaries and recover missing real rows without changing stored TV keys',()=>{
  const actual=code=>new Set(cells(sixth,sixth.VENUE_SEAT_MAPS[code]).map(s=>s.id));
  assert(actual('BSN').has('TV:BSN:1:REG:25:13'));
  assert(actual('BSN').has('TV:BSN:2:REG:7:48'));
  assert(!actual('BSN').has('TV:BSN:3:REG:2:36'));
  assert(!actual('BSN').has('TV:BSN:2:REG:1:51'));
  assert(actual('GWJ').has('TV:GWJ:2:차:5:14'));
  assert(!actual('GWJ').has('TV:GWJ:1:가:1:300'));
  assert(!actual('SNM').has('TV:SNM:2:A:5:1'));
  assert(actual('SNM').has('TV:SNM:2:B:8:31'));
  assert(!actual('SNM').has('TV:SNM:2:B:8:32'));
  assert(actual('SNM').has('TV:SNM:3:A:4:7'));
  assert(actual('SNM').has('TV:SNM:1:WC:1:18'));
  assert(!actual('DGU').has('TV:DGU:1:C:24:1'));
  assert(!actual('DGU').has('TV:DGU:3:C:7:1'));
  assert(actual('DGU').has('TV:DGU:2:L:2:11'));
  assert(!actual('DGU').has('TV:DGU:2:L:2:12'));
});

test('Blue Square is shared with season-only OP and sponsor-name views; Maru numbers remain intact',()=>{
  const api=sixth,base=api.VENUE_SEAT_MAPS.BSQ,el=api.venueSeatMap('BSQ',false,'블루스퀘어 우리은행홀');
  assert.equal(api.SEAT_MAP,base);
  assert.equal(el.venue,'블루스퀘어 우리은행홀');
  assert.deepEqual(plain(base.floors.map(f=>f.rows.reduce((n,r)=>n+api.seatRowCells(f,r).length,0))),[1046,430,270]);
  assert.deepEqual(plain(el.floors.map(f=>f.rows.reduce((n,r)=>n+api.seatRowCells(f,r).length,0))),[974,430,270]);
  for(const floor of el.floors)for(const row of floor.rows)assert.equal(row,base.floors.find(f=>f.id===floor.id).rows.find(r=>r.r===row.r),'regular rows are references, never season copies');
  assert.equal(cells(api,api.VENUE_SEAT_MAPS.GMH).length,1334);
});

test('Charlotte uses the pre-show November 2025 numbers including row zero and the entire pit',()=>{
  const map=seventh.VENUE_SEAT_MAPS.CLT;
  const first=map.floors[0];
  const ids=plain(cells(seventh,map).map(seat=>seat.id));
  assert.equal(ids.length,1251);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(ids.filter(id=>id.startsWith('1-0-')).map(id=>Number(id.split('-')[2])),[12,13,14,31,32,33]);
  assert.deepEqual(ids.filter(id=>id.startsWith('1-OP-')).map(id=>Number(id.split('-')[2])),range(15,29));
  for(const row of range(1,20))assert.equal(ids.includes(`1-${row}-30`),row%2===0);
  assert.deepEqual(plain(seventh.seatChoiceRows(first).slice(0,2).map(row=>row.r)),['OP','0']);
  const second=map.floors[1];
  assert.deepEqual(plain(second.rows.slice(6,9).map(row=>row.r)),['7','cross-aisle','8']);
  assert(!seventh.seatChoiceRows(second).some(row=>row.r==='cross-aisle'));
});

test('map selectors restore legacy TV floors and precise labels while retaining unknown historical records',()=>{
  const context=vm.createContext({});
  vm.runInContext(shared+'\n'+read('productions/kinky-boots-2024-2025-6th/data/schedule.js')+'\n'+read('productions/kinky-boots-2024-2025-6th/data/seat-map.js')+'\n'+read('data.js'),context);
  const app=read('schedule-app.js');
  vm.runInContext(app.slice(app.indexOf('function tourSeatSelectHTML ('),app.indexOf('/* 선택이 바뀌면')),context);
  const rec={seat:'TV:SNM:3:A:4:7'};
  const html=context.seatSelectHTML(rec,{venue:'성남아트센터 오페라하우스'});
  assert.match(html,/<option value="3" selected/);
  assert.match(html,/<option value="A\|4" selected/);
  assert.match(html,/<option value="TV:SNM:3:A:4:7" selected/);
  const stale={seat:'TV:SNM:2:B:8:32'};
  context.seatSelectHTML(stale,{venue:'성남아트센터 오페라하우스'});
  assert.equal(stale.seat,'TV:SNM:2:B:8:32','opening an old invalid record never silently rewrites it');
});

test('newly connected selectors flag obsolete seat IDs without changing existing records',()=>{
  const context=vm.createContext({});
  const production='productions/kinky-boots-2025-2026-7th/data/';
  vm.runInContext([shared,read(production+'schedule.js'),read(production+'seat-map.js'),read('data.js')].join('\n'),context);
  const app=read('schedule-app.js');
  vm.runInContext(app.slice(app.indexOf('function seatSelectHTML ('),app.indexOf('/* 선택이 바뀌면')),context);
  for(const [venue,seat] of [
    ['샤롯데씨어터','1-OP-30'],
    ['GS칼텍스 예울마루 대극장','TV:YSU:1:B:19:3'],
    ['한국소리문화의전당 모악당','TV:JJO:2:E:1:43'],
    ['용인포은아트홀','TV:YIN:1:OP:3:99']
  ]){
    const rec={seat};
    const html=context.seatSelectHTML(rec,{venue});
    assert.match(html,/기존 좌석 확인 필요/);
    assert(!html.includes(`value="${seat}"`));
    assert.equal(rec.seat,seat);
  }
});
