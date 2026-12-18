const loads=[];
const themeRegistry =
  window.BollsarThemeRegistry;

if (!themeRegistry) {
  throw new Error(
    'Theme registry is unavailable'
  );
}

const selectedThemeId =
  themeRegistry.selectedThemeId(WORK.id);

const exportTheme =
  themeRegistry
    .listForProduction(WORK.id)
    .find(
      theme =>
        theme.id === selectedThemeId
    );

const exportFonts =
  exportTheme?.fonts;

const exportStylesheet =
  exportTheme?.settlementExportStylesheet;

const exportBackground =
  exportTheme?.settlementExportBackground;

if (!exportFonts) {
  throw new Error(
    `Settlement export fonts are missing for ${WORK.id}`
  );
}

if (!exportStylesheet) {
  throw new Error(
    `Settlement export stylesheet is missing for ${WORK.id}`
  );
}

if (!exportBackground) {
  throw new Error(
    `Settlement export background is missing for ${WORK.id}`
  );
}

const exportThemeFonts =
  document.getElementById(
    'settlementExportThemeFonts'
  );

if (!exportThemeFonts) {
  throw new Error(
    'Settlement export font stylesheet element is missing'
  );
}

loads.push(
  new Promise((resolve, reject) => {
    exportThemeFonts.onload = () => {
      document.fonts.load('16px "Cafe24 Ssurround Air"', '킹키부츠').then(resolve, reject);
    };

    exportThemeFonts.onerror = reject;
    exportThemeFonts.href =
      exportFonts;
  })
);

const exportThemeStylesheet =
  document.getElementById(
    'settlementExportThemeStylesheet'
  );

if (!exportThemeStylesheet) {
  throw new Error(
    'Settlement export stylesheet element is missing'
  );
}

loads.push(
  new Promise((resolve, reject) => {
    exportThemeStylesheet.onload = resolve;
    exportThemeStylesheet.onerror = reject;
    exportThemeStylesheet.href =
      exportStylesheet;
  })
);

const exportBackdrop =
  document.querySelector('.backdrop');

if (!exportBackdrop) {
  throw new Error(
    'Settlement export backdrop element is missing'
  );
}

document.querySelector('.resume-photo img').src = ACTORS.hong.photo;
for (const image of document.querySelectorAll('.resume-logo, .resume-clip-loop, .resume-photo img')) {
  loads.push(image.decode());
}

loads.push(
  new Promise((resolve, reject) => {
    exportBackdrop.onload = resolve;
    exportBackdrop.onerror = reject;
    exportBackdrop.src = exportBackground;
  })
);
const cast = document.getElementById('cast');
const groupPositions = [[150,170,237],[397,170,237],[150,330,174],[335,330,174],[520,330,114]];
const rosterPositions = [[150,477,484,6,41],[150,565,330,6,33],[490,565,144,3,32],[150,685,484,6,33]];
const groups = [
  ...ROLES.map((role, index) => ({
    name:role.name, position:groupPositions[index],
    actors:(role.id === 'lola' ? ['euntae', 'jaerim', 'hong', 'seokyung'] : role.actors)
      .map(id => ({ ...ACTORS[id], role:role.name, id }))
  })),
  ...SIXTH_SETTLEMENT_ROSTER.map((group, index) => ({ ...group, position:rosterPositions[index] }))
];
for (const group of groups) {
  const [x,y,width,columns=group.actors.length,portraitWidth] = group.position;
  const section = document.createElement('section');
  section.className = portraitWidth ? 'group bottom' : 'group primary';
  Object.assign(section.style, {left:x+'px',top:y+'px',width:width+'px'});
  const title = document.createElement('h2');
  title.className = 'role'; title.textContent = group.name; section.append(title);
  for (let start = 0; start < group.actors.length; start += columns) {
    const row = document.createElement('div'); row.className = 'actors';
    for (const actor of group.actors.slice(start, start + columns)) {
      const card = document.createElement('div'); card.className = 'actor';
      card.style.width = (portraitWidth || 54) + 'px';
      const frame = document.createElement('div');
      frame.className = 'portrait';
      const portrait = document.createElement('canvas');
      portrait.width = 180;
      portrait.height = 240;
      portrait.setAttribute('role', 'img');
      portrait.setAttribute('aria-label', actor.name + ' · ' + actor.role);
      const image = new Image();
      image.src = actor.photo;
      loads.push(image.decode().then(() => {
        const scale = Math.max(portrait.width / image.naturalWidth, portrait.height / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        portrait.getContext('2d').drawImage(image, (portrait.width - w) / 2, (portrait.height - h) / 2, w, h);
      }));
      frame.append(portrait);
      card.append(frame);
      if (actor.id) {
        const name = document.createElement('div'); name.className = 'name'; name.textContent = actor.name;
        const count = document.createElement('div'); count.className = 'count'; count.dataset.actor = actor.id;
        card.append(name,count);
      }
      row.append(card);
    }
    section.append(row);
  }
  cast.append(section);
}
const pairList=document.getElementById('pair-list');
const pairBox=document.getElementById('pair-box');
window.setPairCombinations=(pairs=[])=>{
  pairBox.hidden=!pairs.length;
  pairList.replaceChildren();
  for(const pair of pairs.slice(0,4)){
    const row=document.createElement('div');row.className='pair-row';
    const names=Array.isArray(pair)?pair:(pair.names||[]);
    const name=document.createElement('span');name.className='pair-name';name.textContent=names.slice(0,4).join(' ');row.append(name);
    const count=document.createElement('span');count.className='pair-count';
    if(!Array.isArray(pair))count.textContent=(pair.watched||'　')+' / '+pair.total;
    row.append(count);
    pairList.append(row);
  }
};
window.setPairCombinations();
const seatFloors=document.getElementById('seat-floors');
let exportSeatMap = SEAT_MAP;
function renderSeatMap(map) {
exportSeatMap = map;
seatFloors.replaceChildren();
document.getElementById('seat-map-venue').textContent = map.venue;
for(const floor of map.floors){
  const meta=floorGrid(floor),wrap=document.createElement('section');wrap.className='seat-floor';
  const occupied=new Set(floor.rows.flatMap(row=>[...seatRowCells(floor,row).map(cell=>cell.gc),...(row.accessible||[])]));
  const aisleCols=new Set(meta.labelGc.slice(1,-1).flatMap(gc=>Array.from({length:AISLE_W},(_,i)=>gc+i)).concat(floor.spacerCols||[]));
  const tracks=Array.from({length:meta.cols},(_,i)=>occupied.has(i+1)?'16px':aisleCols.has(i+1)?'10px':'0px').join(' ');
  wrap.innerHTML=`<div class="seat-floor-title">${floor.label}</div><div class="seat-rows"></div>`;
  const rowsEl=wrap.querySelector('.seat-rows');
  for(let ri=0;ri<floor.rows.length;ri++){
    const row=floor.rows[ri];
    const currentCols=new Set(seatRowCells(floor,row).map(cell=>cell.gc));
    const belowRow=floor.rows[ri+1];
    const belowCols=belowRow
      ? new Set(seatRowCells(floor,belowRow).map(cell=>cell.gc))
      : null;
    const line=document.createElement('div');line.className='seat-row';line.style.gridTemplateColumns=tracks;
    for(const gc of meta.labelGc.slice(1,-1)){
      const label=document.createElement('span');label.className='row-label';label.style.gridColumn=`${gc}/span ${AISLE_W}`;label.textContent=row.label??row.r;line.append(label);
    }
    for(const cell of seatRowCells(floor,row)){
      const seat=document.createElement('span');seat.className='seat-cell';seat.dataset.seat=cell.id;seat.dataset.number=cell.no;seat.style.gridColumn=cell.gc;seat.textContent=Number(cell.no)%5===0?cell.no:'';seat.setAttribute('aria-label',seatLabel(cell.id,map));
      if(!currentCols.has(cell.gc+1))seat.classList.add('edge-r');
      if(!belowCols?.has(cell.gc))seat.classList.add('edge-b');
      line.append(seat);
    }
    for(const col of row.accessible||[]){
      const marker=document.createElement('span');marker.className='row-label';marker.style.gridColumn=col;marker.textContent='♿';marker.setAttribute('aria-label','휠체어 위치 · 공식 도면에 좌석번호 미표기');line.append(marker);
    }
    for(const header of row.headers||[]){
      const label=document.createElement('span');label.className='row-label';label.style.gridColumn=`${header.col}/span ${header.span}`;label.textContent=header.label;line.append(label);
    }
    rowsEl.append(line);
  }
  seatFloors.append(wrap);
}
}
function fitSeatMap() {
  const panel=document.querySelector('.seat-panel');
  panel.style.width='912px';
  const width=Math.max(912,...[...seatFloors.querySelectorAll('.seat-row')].map(row=>row.scrollWidth+40));
  panel.style.width=width+'px';
  const height=seatFloors.offsetTop+seatFloors.offsetHeight;
  const scale=Math.min(.79,816/width,580/height);
  panel.style.left=(674+(816-width*scale)/2)+'px';
  panel.style.top=(310+(580-height*scale)/2)+'px';
  panel.style.transform=`scale(${scale})`;
  window.SeatLines?.renderExport(document);
}
renderSeatMap(SEAT_MAP);
const regionalVenues = [['부산', '부산 드림씨어터'], ['광주', '광주예술의전당 대극장'], ['김해', '김해문화의전당 마루홀'], ['성남', '성남아트센터 오페라하우스'], ['고양', '고양아람누리 아람극장'], ['세종', '세종예술의전당 대공연장'], ['대구', '계명아트센터']];
const regionalStats = document.getElementById('regional-stats');
for (const [region, venue] of regionalVenues) {
  const row = document.createElement('div');
  row.className = 'regional-stat';
  const label = document.createElement('span');
  label.className = 'regional-name';
  label.textContent = region;
  const count = document.createElement('span');
  count.className = 'regional-count';
  count.dataset.venue = venue;
  row.append(label, count);
  regionalStats.append(row);
}
// Preview-only input boundary: the service can pass its selected visitColors and filtered performances.
window.setSettlementPreview=({visitColors={},records=[],performances=PERFS,includeTour=true,seatVenue=SEAT_MAP.venue}={})=>{
  const map=(includeTour&&seatMapForVenue(seatVenue))||SEAT_MAP;
  if(map!==exportSeatMap)renderSeatMap(map);
  regionalStats.hidden=!includeTour || !regionalVenues.length;
  const palette=Object.fromEntries(SEAT_COLORS.map(c=>[c.id,c.hex]));
  for(const swatch of document.querySelectorAll('.check')){
    const id=visitColors[swatch.dataset.level];
    swatch.style.setProperty('--visit-color',palette[id]||'transparent');
  }
  const visits=new Map();
  for(const item of records){
    const perf=item.perf||item;
    if((perf.venue||WORK.venue)!==map.venue)continue;
    const seat=item.rec?.seat||item.seat;
    if(seat)visits.set(seat,(visits.get(seat)||0)+1);
  }
  for(const seat of document.querySelectorAll('.seat-cell')){
    const level=Math.min(visits.get(seat.dataset.seat)||0,4);
    const color=level&&palette[visitColors[level]];
    seat.classList.toggle('on',!!level);
    seat.style.background=color||'transparent';
    seat.style.color=color?'#160f1f':'';
    seat.textContent=(level||Number(seat.dataset.number)%5===0)?seat.dataset.number:'';
  }
  document.getElementById('total').textContent=records.length+' / '+performances.length;
  for(const count of regionalStats.querySelectorAll('[data-venue]')){
    const venue=count.dataset.venue;
    const total=performances.filter(perf=>perf.venue===venue).length;
    const watched=records.filter(item=>(item.perf||item).venue===venue).length;
    count.textContent=watched+' / '+total;
  }
  for(const count of document.querySelectorAll('[data-actor]')){
    const id=count.dataset.actor;
    const total=performances.filter(p=>Object.values(p.cast).includes(id)).length;
    const watched=records.filter(p=>Object.values((p.perf||p).cast||{}).includes(id)).length;
    count.textContent=watched+' / '+total;
  }
  fitSeatMap();
};
window.setSettlementPreview({visitColors:{1:'plum',2:'rose',3:'gold',4:'moss'}});
window.previewReady=Promise.all([...loads,document.fonts.ready]).then(()=>{
  const expectedSeats=exportSeatMap.floors.reduce((sum,floor)=>sum+floor.rows.reduce((n,row)=>n+seatRowCells(floor,row).length,0),0);
  if(document.querySelectorAll('.seat-cell').length!==expectedSeats)throw Error('Seat inventory mismatch');
  if(document.querySelectorAll('[data-actor]').length!==ROLES.reduce((sum,role)=>sum+role.actors.length,0))throw Error('Cast inventory mismatch');
  if(document.querySelectorAll('#cast canvas').length!==groups.reduce((sum,group)=>sum+group.actors.length,0))throw Error('Portrait inventory mismatch');
  fitSeatMap();
  document.body.dataset.verified='PASS: sixth-season casting and venue seats';
}).catch(error=>{document.body.dataset.verified='FAIL: '+error.message;throw error;});

window.exportSettlementPng=async()=>{
  await window.previewReady;
  fitSeatMap();
  const canvas=await html2canvas(document.getElementById('board'),{
    scale:2,width:1586,height:992,backgroundColor:null,logging:false,useCORS:false
  });
  return await new Promise((resolve,reject)=>
    canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG encoding failed')),'image/png')
  );
};
