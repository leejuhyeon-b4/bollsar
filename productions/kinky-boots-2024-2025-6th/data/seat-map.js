/* Reuse shared seat IDs and apply season-specific layouts where documented. */
const AISLE_W = 3;
const SEAT_MAP = venueSeatMap('BSQ', true, '블루스퀘어 신한카드홀');
const GIMHAE_SEAT_MAP = venueSeatMap('GMH');
const SEJONG_SEAT_MAP = (() => {
  // https://www.sjac.or.kr/storage/ck/2024/11/ohjQtgh8IxQwuXXik1Bx.jpg
  const source = venueSeatMap('SEJ');
  // shortcut: round half-seat offsets to the shared grid until it supports fractional columns.
  const leftB = [18,18,18,18,18,17,17,17,17,16,16,16,16,15,15,15,15,14];
  const leftE = [21,20,20,19,19,19,18];
  const boxRows = [6,8,9,11,13];
  return {
    ...source,
    legacyFloors:source.floors,
    note:'6연 공식 공연 배치도입니다. OP 62석은 추가 오픈 예정으로 표시되며, 휠체어석은 이미지에 표시되지 않습니다.',
    floors:source.floors.map(floor => {
      const first = floor.id === '1';
      const cols = first ? 48 : 55;
      const boxes = floor.rows.flatMap(row => row.seats.filter(seat => /^BOX[12]$/.test(seat.zone)));
      const rows = floor.rows.flatMap(row => {
        const n = Number(row.r);
        if (n === 19 || /^(wheelchair-labels|box)/.test(row.r)) return [];
        if (row.op && /^OP[123]$/.test(row.r)) {
          const opRow = Number(row.r.slice(2));
          const right = opRow === 3 ? 18 : 17;
          return [{...row, seats:row.seats.map(seat => {
            const number = Number(seat.label);
            const col = number >= right ? 37 + number - right
              : number >= 6 ? (opRow === 3 ? 19 : 20) + number - 6 : 7 + number;
            return {...seat,col};
          }), headers:[{col:13,span:2,label:row.r},{col:35,span:2,label:row.r}]}];
        }
        const heading = (col,span,label) => ({col,span,label});
        if (!n) {
          const headers = {
            OPheader:[heading(8,34,'OP')],
            header:first ? [heading(1,12,'A'),heading(14,21,'B'),heading(37,12,'C')]
              : [heading(1,14,'D'),heading(18,20,'E'),heading(42,14,'F')],
            'cross-aisle':[heading(1,6,'GATE 4'),heading(43,6,'GATE 1')],
            rear:first ? [heading(12,6,'GATE 3'),heading(33,6,'GATE 2')]
              : [heading(13,6,'GATE 6'),heading(39,6,'GATE 5')]
          };
          return [{...row,headers:headers[row.r] || []}];
        }
        const starts = first ? {A:n <= 13 ? 3 : 0,B:leftB[n-1]-1,C:36}
          : {D:0,E:leftE[n-1]-1,F:41};
        const seats = row.seats.filter(seat => seat.zone in starts).map(seat => ({
          ...seat,col:starts[seat.zone]+Number(seat.label)
        }));
        seats.push(...boxes.filter(seat => boxRows[Math.floor((Number(seat.label)-1)/2)] === n)
          .map(seat => ({...seat,col:(seat.zone === 'BOX1' ? 1 : 47) + (Number(seat.label)-1)%2})));
        const headers = first ? [heading(13,1,row.r),heading(36,1,row.r)] : [];
        if (first && n === 5) headers.push(heading(1,4,'BOX 1'),heading(45,4,'BOX 2'));
        return [{...row,seats,headers}];
      });
      return {...floor,cols,rows,spacerCols:[]};
    })
  };
})();
const TOUR_SEAT_VENUES = Object.freeze({
  // Official OP additional opening: 2024-11-06 16:00; physical numbers come from the shared plan.
  '고양아람누리 아람극장': { code:'GOY', map:venueSeatMap('GOY') },
  '김해문화의전당 마루홀': { code:'GMH', map:GIMHAE_SEAT_MAP },
  '부산 드림씨어터': { code:'BSN', map:venueSeatMap('BSN') },
  '광주예술의전당 대극장': { code:'GWJ', map:venueSeatMap('GWJ') },
  '성남아트센터 오페라하우스': { code:'SNM', map:venueSeatMap('SNM') },
  '세종예술의전당 대공연장': { code:'SEJ', map:SEJONG_SEAT_MAP },
  // shortcut: the 2025 C13 positions need a dated plan; do not invent pre-renovation numbers.
  '계명아트센터': { code:'DGU', map:venueSeatMap('DGU') }
});
