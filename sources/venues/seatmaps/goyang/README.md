# 고양아람누리 아람극장 (GOY)

2026-11-16 검증. 시즌별 복사본 없이 `venues/seat-maps.js`의 물리 좌석 원본을 6·7연이 참조한다.

- [공식 2026-07-13 XLS 공지](https://partner.artgy.or.kr/Rent/Community/Notice/Notice.aspx?id=10347&mode=2&soption=1), 보존 `official-202607.xls` / 파싱 결과 `official-cells.json`.
- [공식 2021-07 PDF](https://www.artgy.or.kr/static/download/tech/web/data/operahouse/seat/seatdiagram_202107.pdf), 보존 `official-202107.pdf`.
- [공식 극장 안내](https://www.artgy.or.kr/aram/theater.aspx): 1층963 / 2층264 / 3층345 / 4층315 = 1,887석.
- [6연 공식 상품](https://nol.yanolja.com/ticket/products/24014894): 2024-12-28~29, 동일 아람극장.
- [6연 OP 추가 오픈 공지](https://ticketimage.interpark.com/240148942024/11/05/b2be8d26.jpg): 2024-11-06 16:00, 최초 오픈 때 보류한 OP 추가 개방. 보존 `sixth-op-opening.jpg`.
- [6연 등급도](https://ticketimage.interpark.com/240148942024/11/01/86fc18df.jpg): 전면 OP 블록을 VIP로 표시. 보존 `sixth-grade-map.jpg`. 번호 없는 등급도이므로 실제 번호는 공연장 도면과 대조했다.
- [7연 공식 공연](https://m.artgy.or.kr/Ticket/Performance/Details?performanceId=9185), [공식 상품25013702](https://nol.yanolja.com/ticket/products/25013702): 2025-11-01~09, 동일 아람극장. 사용자 정정으로 OP 개방 사실을 확인했다. **이 서비스는 관극 좌석 기록용이므로 회차별 판매 여부와 무관하게 검증된 물리 OP112석 전체를 6·7연에서 선택·기록할 수 있다.** 대구26001713은 고양의 근거로 사용하지 않는다.

`inventory.json`은 XLS 셀에서 전사한 독립 fixture다. `sourceRow`와 좌석 `col`로 원본 위치를 추적한다. 제품 카탈로그에서 기대값을 역생성하지 않았다. PDF와 XLS의 92개 숫자 행·1,970개 항목도 별도 비교하여 일치했다.

| 층 | 번호 있는 좌석 | 번호 없는 휠체어 위치 | 총수 |
|---|---:|---:|---:|
| 1 | 937 (OP112 포함) | 26 | 963 |
| 2 | 264 | 0 | 264 |
| 3 | 345 | 0 | 345 |
| 4 | 315 | 0 | 315 |
| 합계 | 1,861 | 26 | 1,887 |

OP1~4열의 물리 번호는 각각 1~22 / 1~28 / 1~30 / 1~32다. 일반석은 각 층 A/B/C, 측면은 각 층 L1~L3·R1~R3이다. 박스에는 공식 열번호가 없으며 내부 TV ID의 row1은 식별용 센티널이다. 1층 A/C19열은 없고 B19열만 있다. 뒤쪽 콘솔과 2~4층 번호 사이의 빈칸, 횡통로도 좌표로 보존했다.

1층24열 휠체어 26곳에는 공식 번호가 없어 위치만 표시한다. W1~W26 같은 임의 선택·저장 ID를 생성하지 않았다. 휠체어/박스/시야제한·극장유보 위치가 포함된 원본을 함께 보존한다. 4층 유효/시야제한 분류는 PDF263/52와 XLS259/56으로 다르지만 총315 및 번호 목록은 동일하다. 판매 가능 여부나 좌석 등급을 코드에서 추정하지 않는다.

좌석의 기록 가능 여부는 공식 공연장 도면의 실제 번호 목록으로 결정한다. 회차별 판매·유보 범위는 기록 제한 조건이 아니며 추가 확인도 필요하지 않다. 두 시즌 모두 같은 GOY 원본의 OP1~4열 전체를 사용한다. 기존 정상 TV 기록은 OP를 포함해 그대로 복원하며, 실제 목록에 없는 번호·의미 확인이 필요한 구형 GY 기록은 삭제/자동 변환하지 않고 확인 필요로 구분한다.

재검증: `node --test tests/goyang-seat-map.test.cjs tests/kinky-sixth-goyang.test.cjs`. 독립 원본 비교 결과는 `output/kinky-goyang-seat-repair/`, 두 시즌 OP 전체 기록의 최신 화면·PNG 검증은 `output/kinky-goyang-op-complete/`에 있다.
