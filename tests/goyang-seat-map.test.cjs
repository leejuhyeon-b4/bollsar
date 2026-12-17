const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {test}=require('node:test');
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const plain=value=>JSON.parse(JSON.stringify(value));
const venue='고양아람누리 아람극장';
const inventory=JSON.parse(read('sources/venues/seatmaps/goyang/inventory.json'));
const app=read('schedule-app.js');
const storedId=(floor,seat)=>`TV:GOY:${floor}:${seat.zone}:${seat.row||1}:${seat.number}`;
function load(season){
  const context=vm.createContext({track(){},render(){},saved:0});
  vm.runInContext(read('venues/seat-maps.js')+'\n'+['schedule.js','seat-map.js'].map(file=>read(`productions/kinky-boots-${season}/data/${file}`)).join('\n')+'\n'+read('data.js'),context);
  vm.runInContext(app.slice(app.indexOf('function setSeatForPerf ('),app.indexOf('/* ═══ 좌석 선택'))+'\n'+app.slice(app.indexOf('function seatSelectHTML ('),app.indexOf('/* 선택이 바뀌면'))+`
    saveRecords=()=>{saved++;};
    this.api={VENUE_SEAT_MAPS,venueSeatMap,TOUR_SEAT_VENUES,seatMapForVenue,seatChoiceRows,seatRowCells,seatLabel,perfKey,
      setSeatForPerf,seatSelectHTML,perf:PERFS.find(p=>p.venue===${JSON.stringify(venue)}),
      seed(seat){MY_RECORDS=[{key:perfKey(this.perf),seat}];},
      record(){return MY_RECORDS[0];},saved(){return saved;}};`,context);
  return context.api;
}
const sixth=load('2024-2025-6th');
const seventh=load('2025-2026-7th');
const seats=map=>map.floors.flatMap(f=>f.rows.flatMap(r=>r.seats));

test('Goyang row and box labels occupy empty cells and OP labels disappear only from an optional filtered view',()=>{
  for(const api of [sixth,seventh])for(const floor of api.seatMapForVenue(venue).floors)for(const row of floor.rows){
    const occupied=new Set(row.seats.map(seat=>seat.col));
    for(const header of row.headers||[])for(let col=header.col;col<header.col+header.span;col++)assert(!occupied.has(col),floor.id+'/'+row.r+' '+header.label);
  }
  for(const api of [sixth,seventh])assert(api.venueSeatMap('GOY',false).floors.every(f=>f.rows.every(r=>(r.headers||[]).every(h=>!h.op))));
});

test('every numbered Goyang seat and its source position matches the independent official inventory',()=>{
  const map=sixth.VENUE_SEAT_MAPS.GOY;
  const expected=inventory.floors.flatMap(f=>f.rows.flatMap(r=>r.seats.map(s=>({id:storedId(f.id,s),floor:f.id,sourceRow:String(r.sourceRow),zone:s.zone,row:String(s.row||''),number:String(s.number),col:s.col}))));
  const actual=map.floors.flatMap(f=>f.rows.flatMap(r=>r.seats.map(s=>({id:s.id,floor:f.id,sourceRow:r.r,zone:s.zone,row:s.row,number:s.no,col:s.col}))));
  assert.deepEqual(plain(actual),expected);
  assert.equal(new Set(actual.map(s=>s.id)).size,1861);
  assert.deepEqual(plain(map.floors.map(f=>seats({floors:[f]}).length)),[937,264,345,315]);
  for(const f of map.floors){
    assert.deepEqual(plain(sixth.seatChoiceRows(f).flatMap(r=>r.seats.map(s=>s.id))).sort(),plain(seats({floors:[f]}).map(s=>s.id)).sort());
    for(const r of f.rows){
      assert.equal(new Set(r.seats.map(s=>s.col)).size,r.seats.length,'no seat position overlaps');
      assert(r.seats.every(s=>s.col>0&&s.col<=f.cols));
      assert.deepEqual(plain(sixth.seatRowCells(f,r).map(s=>[s.id,s.no,s.gc])),plain(r.seats.map(s=>[s.id,s.label,s.col])));
    }
  }
});

test('OP boundaries, side boxes and all 26 unnumbered wheelchair positions are preserved without invented IDs',()=>{
  const map=sixth.VENUE_SEAT_MAPS.GOY,all=seats(map),ids=new Set(all.map(s=>s.id));
  assert.deepEqual(plain([1,2,3,4].map(row=>all.filter(s=>s.zone==='OP'&&s.row===String(row)).map(s=>Number(s.no)))),[22,28,30,32].map(n=>Array.from({length:n},(_,i)=>i+1)));
  for(const [row,last]of [[1,22],[2,28],[3,30],[4,32]]){
    assert(ids.has(`TV:GOY:1:OP:${row}:${last}`));
    assert(!ids.has(`TV:GOY:1:OP:${row}:${last+1}`));
  }
  for(const invalid of ['TV:GOY:1:OP:99:99','TV:GOY:1:OP:5:1','TV:GOY:2:OP:1:1','TV:GOY:1:A:19:1','TV:GOY:1:B:24:1','TV:GOY:4:A:7:1'])assert(!ids.has(invalid));
  for(const f of map.floors){
    assert.deepEqual([...new Set(seats({floors:[f]}).filter(s=>/^[LR]/.test(s.zone)).map(s=>s.zone))].sort(),['L1','L2','L3','R1','R2','R3']);
    for(const s of seats({floors:[f]}).filter(s=>/^[LR]/.test(s.zone)))assert.match(s.title,/박스 \d+번$/);
  }
  const actual=map.floors.flatMap(f=>f.rows.flatMap(r=>r.accessible||[]));
  assert.deepEqual(plain(actual),inventory.floors.flatMap(f=>f.rows.flatMap(r=>r.accessible||[])));
  assert.equal(actual.length,26);
  assert.equal(all.filter(s=>s.zone==='WC').length,0);
  assert.equal(all.length+actual.length,1887);
});

test('both seasons reference the full GOY physical source while optional OP filtering preserves regular seats and boxes',()=>{
  for(const api of [sixth,seventh]){
    const source=api.VENUE_SEAT_MAPS.GOY,map=api.seatMapForVenue(venue);
    assert.equal(api.TOUR_SEAT_VENUES[venue].code,'GOY');
    assert.equal(map,api.TOUR_SEAT_VENUES[venue].map);
    assert.equal(map,source,'both seasons use the full shared physical inventory');
    assert.equal(seats(map).length,1861);
    const filtered=api.venueSeatMap('GOY',false),current=seats(filtered);
    assert.equal(current.length,1749);
    assert(current.every(s=>s.zone!=='OP'));
    assert.deepEqual(plain(current.map(s=>s.id)).sort(),plain(seats(source).filter(s=>s.zone!=='OP').map(s=>s.id)).sort());
    for(const floor of filtered.floors)for(const row of floor.rows){
      const original=source.floors.find(f=>f.id===floor.id).rows.find(r=>r.r===row.r);
      if(!original.seats.some(s=>s.zone==='OP'))assert.equal(row,original,'regular rows keep their shared reference');
      else for(const seat of row.seats)assert(original.seats.includes(seat),'mixed OP/box rows retain shared seat objects');
    }
    assert(current.some(s=>s.id==='TV:GOY:1:L1:1:1'));
    assert(current.some(s=>s.id==='TV:GOY:1:R1:1:3'));
  }
});

test('saving rejects phantom, malformed and foreign venue seats without changing or saving an existing record',()=>{
  for(const api of [sixth,seventh]){
    assert.match(api.seatSelectHTML({seat:null},api.perf),/<option value="" selected>좌석 선택<\/option>/);
    const legacy='TV:GOY:1:OP:99:99';
    api.seed(legacy);
    const before=api.saved();
    for(const id of [legacy,'TV:GOY:1:OP:98:53','TV:GOY:1:OP:1:23','TV:GOY:1:OP:2:29','TV:GOY:1:OP:3:31','TV:GOY:1:OP:4:33','TV:GOY:1:OP:5:1','TV:GOY:2:OP:1:1','TV:GOY:1:B:24:1','TV:GOY:1:A:19:1','TV:BSN:1:REG:1:11','1-1-1','<bad>','']){
      api.setSeatForPerf(api.perf,id);
      assert.equal(api.record().seat,legacy);
      assert.equal(api.saved(),before);
    }
    const valid='TV:GOY:4:C:6:11';
    api.setSeatForPerf(api.perf,valid);
    assert.equal(api.record().seat,valid);
    assert.equal(api.saved(),before+1);
    api.setSeatForPerf(api.perf,null);
    assert.equal(api.record().seat,null);
  }
});

test('both seasons save all 112 physical OP seats and restore existing actual OP records without pending state or mutation',()=>{
  const physicalOP=inventory.floors.flatMap(f=>f.rows.flatMap(r=>r.seats.filter(s=>s.zone==='OP').map(s=>storedId(f.id,s))));
  assert.equal(physicalOP.length,112);
  for(const api of [sixth,seventh])for(const id of physicalOP){
    api.seed(null);
    const before=api.saved();
    api.setSeatForPerf(api.perf,id);
    assert.equal(api.record().seat,id);
    assert.equal(api.saved(),before+1);
    const stored=plain(api.record());
    api.seed(stored.seat);
    const restoredBefore=api.saved(),html=api.seatSelectHTML(api.record(),api.perf);
    assert.doesNotMatch(html,/기존 좌석 확인 필요/);
    assert(html.includes(`<option value="${id}" selected>`),'actual OP number is selected: '+id);
    assert(html.includes(`<option value="OP|${id.split(':')[4]}" selected>`),'actual OP row is selected: '+id);
    assert.doesNotMatch(api.seatLabel(id,api.seatMapForVenue(venue)),/좌석 확인 필요/);
    assert.deepEqual(plain(api.record()),stored);
    assert.equal(api.saved(),restoredBefore);
  }
});

test('legacy invalid seats stay unchanged and visibly pending until the user chooses a confirmed seat',()=>{
  const select=(html,name)=>html.match(new RegExp(`<select class="${name}"[^>]*>([\\s\\S]*?)</select>`))[1];
  for(const api of [sixth,seventh]){
    const legacy='TV:GOY:1:OP:99:99';
    api.seed(legacy);
    const before=api.saved(),html=api.seatSelectHTML(api.record(),api.perf);
    assert.match(html,/기존 좌석은 보존했습니다/);
    for(const name of ['js-sf','js-sr','js-sn']){
      const options=select(html,name);
      assert.match(options,/<option value="" selected>기존 좌석 확인 필요<\/option>/);
      assert.equal((options.match(/ selected/g)||[]).length,1);
    }
    assert.equal(api.record().seat,legacy);
    assert.equal(api.saved(),before);
    assert.match(api.seatLabel(legacy,api.seatMapForVenue(venue)),/99열 99번 · 좌석 확인 필요/);
    assert.match(api.seatLabel('GY:1:B:1:1',api.seatMapForVenue(venue)),/좌석 확인 필요/);
    const valid='TV:GOY:4:C:6:11';
    assert.doesNotMatch(api.seatSelectHTML({seat:valid},api.perf),/기존 좌석 확인 필요/);
    assert.equal(api.seatLabel(valid,api.seatMapForVenue(venue)),venue+' 4층 C구역 6열 11번');
  }
});
