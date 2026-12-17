# 전주 한국소리문화의전당 모악당

- [무대기술자료 및 층별 정원](https://www.sori21.co.kr/site/1/menu/35/content/21)
- [공식 좌석배치도 XLS](https://www.sori21.co.kr/img/down/3_stage_tech/01/%EB%AA%A8%EC%95%85%EB%8B%B9_%EC%A2%8C%EC%84%9D%EB%B0%B0%EC%B9%98%EB%8F%84_20261026.xls), 사본 `official-20261026.xls`
- [공식 좌석배치도 PDF](https://www.sori21.co.kr/img/down/3_stage_tech/01/%EB%AA%A8%EC%95%85%EB%8B%B9%EC%A2%8C%EC%84%9Da3.pdf)
- [운영사 층별 좌석 안내](https://www.sori21.co.kr/site/1/menu/78/content/55) · [2층 원본 이미지](https://www.sori21.co.kr/img/sub/seat/mo_2f.jpg)
- [공연장 공식 공연 페이지](https://www.sori21.co.kr/site/1/menu/9/show/performance/23991) · [등급별 배치도](https://www.sori21.co.kr/files/20250922/6185a401df284f7fbe99949494c14145.jpg) · [11월 25일 할인 공지](https://www.sori21.co.kr/files/20251125/5d778671efaa4ba8b2b473024c72fe55.jpg)
- [2025년 11월 킹키부츠 전주 예매 공지](https://nol.yanolja.com/ticket/products/25013943) · [문화체육관광부 공연 안내](https://www.mcst.go.kr/site/s_culture/culture/cultureView.jsp?pRo=22&pSeq=62132)

공식 XLS의 `모악당` 시트에서 1층 12~35행, 2층 38~51행, 3층 54~61행의 실제 숫자 셀을 전사했다. `inventory.json`의 `sourceRow`와 `sourceColumn`은 1부터 시작하는 원본 셀 위치다. A~E블록의 번호는 층마다 다시 시작하며 각 블록 내에서 연속한다. 좌석 ID의 열 값 1은 기존 저장 형식에서 사용하는 고정값이다. 정산판의 배치 행·열은 XLS 셀 위치를 따르고 1층 가로통로에 대응하는 빈 행을 둔다.

| 층 | A | B | C | D | E | 등록 |
|---|---:|---:|---:|---:|---:|---:|
| 1층 | 192 | 219 | 250 | 219 | 192 | 1,072 |
| 2층 | 129 | 94 | 129 | 94 | 128 | 574 |
| 3층 | 87 | 64 | 88 | 64 | 87 | 390 |
| 합계 | | | | | | 2,036 |

시설 소개의 2,037석과 대조했을 때 차이 1석은 2층 E블록 43번이다. PDF는 해당 위치를 X로 표시하고, XLS에는 해당 번호가 비어 있으며 2층 표제가 574석이다. 운영사의 고객용 2층 이미지도 그 구간을 휠체어 위치 10곳으로 표시한 뒤 다음 줄을 44번부터 시작한다. E43을 선택 가능한 좌석으로 추가하지 않았다. 휠체어석 26곳은 1층 A·E 57~64번과 2층 E 33~42번이며 모두 위 등록 수에 포함된다.

2025년 11월 예매 공지는 OP 판매 보류와 추후 개방 가능성을 명시한다. 공연장에 게시된 당시 등급도는 1·2층 A~E 블록을 표시한다. 11월 25일 할인 공지는 OP 개방을 언급하지 않는다. 해당 공연의 후속 OP 개방 공지와 해당 피트의 전체 번호·열을 표시한 공식 좌석표가 확인되면 OP를 연결할 수 있다. 현재 시설 도면과 엑셀은 OP 번호를 제공하지 않는다.
