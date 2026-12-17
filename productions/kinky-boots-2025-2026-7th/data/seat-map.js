/* Season policy only; physical inventories live once in venues/seat-maps.js. */
const AISLE_W = 3;
const SEAT_MAP = venueSeatMap('CLT');
const TOUR_SEAT_VENUES = Object.freeze({
  // Viewing records use the physical inventory, including all OP seats regardless of sales policy.
  '고양아람누리 아람극장': { code:'GOY', map:venueSeatMap('GOY') },
  '성남아트센터 오페라하우스': { code:'SNM', map:venueSeatMap('SNM') },
  'GS칼텍스 예울마루 대극장': { code:'YSU', map:venueSeatMap('YSU') },
  '한국소리문화의전당 모악당': { code:'JJO', map:venueSeatMap('JJO') },
  '용인포은아트홀': { code:'YIN', map:venueSeatMap('YIN') },
  '광주예술의전당 대극장': { code:'GWJ', map:venueSeatMap('GWJ') },
  '계명아트센터': { code:'DGU', map:venueSeatMap('DGU') },
  '부산 드림씨어터': { code:'BSN', map:venueSeatMap('BSN') }
});
