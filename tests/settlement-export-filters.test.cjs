const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {test}=require('node:test');
const app=fs.readFileSync('settlement-app.js','utf8');
const exporter=fs.readFileSync('settlement-export.js','utf8');
const fixtures=[
  {id:'seoul-hong',hong:true,tour:false,past:true},
  {id:'seoul-other',hong:false,tour:false,past:true},
  {id:'tour-hong',hong:true,tour:true,past:true},
  {id:'tour-other',hong:false,tour:true,past:true},
  {id:'future-hong',hong:true,tour:false,past:false}
];
test('the image and tab use the same Hong, venue and completed-performance selection',()=>{
  const context=vm.createContext({PERFS:fixtures,isHongPerf:p=>p.hong,isTourPerf:p=>p.tour,isPast:p=>p.past});
  vm.runInContext(app.slice(app.indexOf('const settlementPerformances ='),app.indexOf('function seatVisitCounts')),context);
  for(const [hongOnly,includeTour,completedOnly,expected]of [
    [true,true,true,['seoul-hong','tour-hong']],
    [true,false,true,['seoul-hong']],
    [false,true,true,['seoul-hong','seoul-other','tour-hong','tour-other']],
    [false,false,true,['seoul-hong','seoul-other']],
    [true,true,false,['seoul-hong','tour-hong','future-hong']],
    [true,false,false,['seoul-hong','future-hong']],
    [false,true,false,fixtures.map(p=>p.id)],
    [false,false,false,['seoul-hong','seoul-other','future-hong']]
  ]){
    Object.assign(context,{hongOnly,includeTour,completedOnly});
    assert.deepEqual(Array.from(vm.runInContext('settlementPerformances().map(p=>p.id)',context)),expected);
    assert.equal(vm.runInContext('denominator()',context),expected.length);
  }
});
test('the image displays the supplied total and hides regional rows only when tours are excluded',()=>{
  const total={textContent:''},regionalStats={hidden:false,querySelectorAll(){return [];}};
  const map={venue:'서울'};
  const context=vm.createContext({window:{},regionalStats,PERFS:[],SEAT_COLORS:[],WORK:{venue:'서울'},SEAT_MAP:map,exportSeatMap:map,seatMapForVenue:()=>map,renderSeatMap(){},fitSeatMap(){},document:{querySelectorAll(){return [];},getElementById(){return total;}}});
  const start=exporter.indexOf('window.setSettlementPreview=');
  vm.runInContext(exporter.slice(start,exporter.indexOf('window.setSettlementPreview({',start)),context);
  context.window.setSettlementPreview({performances:[{},{}],records:[{}],includeTour:false});
  assert.equal(total.textContent,'1 / 2');assert.equal(regionalStats.hidden,true);
  context.window.setSettlementPreview({performances:[{},{},{},{}],includeTour:true});
  assert.equal(total.textContent,'0 / 4');assert.equal(regionalStats.hidden,false);
});

test('the seventh-season PNG reserves header space for all eight regional rows above the Seoul map',()=>{
  const css=fs.readFileSync('themes/kinky-boots-2025-2026-7th-lola/settlement/export.css','utf8');
  const stats=css.match(/^#regional-stats\{([^}]+)\}/m)[1];
  const panel=css.match(/^\.seat-panel\{([^}]+)\}/m)[1];
  const pixels=(rule,property)=>Number(rule.match(new RegExp(`(?:^|;)${property}:(\\d+)px`))[1]);
  assert.match(stats,/grid-template-columns:1fr 1fr/);
  const rows=4;
  const statsBottom=pixels(stats,'top')+rows*pixels(stats,'line-height')+(rows-1)*pixels(stats,'gap');
  assert.ok(statsBottom<=pixels(panel,'top'),'regional names and counts cross into the seat panel');
});

test('the seventh-season PNG follows its selected venue and counts only that venue on the map',()=>{
  const seoul={venue:'서울'},busan={venue:'부산 드림씨어터'};
  const rendered=[];
  let fits=0;
  const seat={dataset:{seat:'TV:BSN:1:REG:1:11',number:'11'},style:{},classList:{toggle(){}}};
  const total={};
  const context=vm.createContext({
    window:{},PERFS:[],WORK:seoul,SEAT_MAP:seoul,exportSeatMap:seoul,
    SEAT_COLORS:[{id:'once',hex:'#ff0000'},{id:'twice',hex:'#0000ff'}],
    regionalStats:{querySelectorAll(){return [];}},
    seatMapForVenue:venue=>venue===busan.venue?busan:venue===seoul.venue?seoul:null,
    renderSeatMap(map){context.exportSeatMap=map;rendered.push(map.venue);},
    fitSeatMap(){fits++;},
    document:{getElementById(){return total;},querySelectorAll:selector=>selector==='.seat-cell'?[seat]:[]}
  });
  const start=exporter.indexOf('window.setSettlementPreview=');
  vm.runInContext(exporter.slice(start,exporter.indexOf('window.setSettlementPreview({',start)),context);
  context.window.setSettlementPreview({seatVenue:busan.venue,visitColors:{1:'once',2:'twice'},records:[
    {perf:{venue:busan.venue},rec:{seat:seat.dataset.seat}},
    {perf:{venue:seoul.venue},rec:{seat:seat.dataset.seat}}
  ]});
  assert.deepEqual(rendered,[busan.venue]);
  assert.equal(seat.style.background,'#ff0000','another venue cannot double the selected seat count');
  context.window.setSettlementPreview({seatVenue:busan.venue,includeTour:false});
  assert.deepEqual(rendered,[busan.venue,seoul.venue]);
  assert.equal(fits,2);
});

test('Elisabeth records render without a regional venue registry',()=>{
  const context=vm.createContext({WORK:{venue:'서울'},seatLabel:id=>id});
  vm.runInContext(app.slice(app.indexOf('function tourSeatsHTML ('),app.indexOf('function seatMapHTML (')),context);
  const records=[{perf:{venue:'서울'},rec:{seat:'1-A-1'}}];
  assert.equal(context.tourSeatsHTML(records),'');
  assert.equal(context.tourSeatsHTML([]),'');
});
