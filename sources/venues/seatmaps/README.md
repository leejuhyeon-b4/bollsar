# 공용 공연장 좌석도 출처와 독립 검증 자료

공연 시즌을 검증할 때는 해당 시즌 공식 공연 배치도의 번호와 위치를 우선한다. 공용 도면과 다르면 해당 시즌에만 적용한다. 시설 정원 표기는 참고값으로 남긴다.

2026-11-12 공식 좌석도 대조 작업에서 보존한 자료다. 좌석번호 fixture는 제품의 공용 카탈로그를 읽어서 만든 기대값이 아니라, 별도로 확보한 공식 원본의 전사 결과다. 공연장 구조만 담으며 관극 기록·계정·판매 좌석 등급은 담지 않는다.

제품 카탈로그와 별도로 다음 네 JSON을 테스트의 비교 근거로 사용할 수 있다. 각 JSON은 작업 중 확보한 기존 조사 결과를 바이트 변경 없이 복사했다. 함께 보존한 이미지·XLS도 원본 사본이며 편집하거나 재인코딩하지 않았다. 기존 알라딘 원본은 수정하지 않았다.

| 공연장 | 독립 fixture | 확인된 번호 목록 |
|---|---|---|
| 부산 드림씨어터 (BSN) | `busan/inventory.json` | 1층 1,028 / 2층 398 / 3층 280, 합계 1,706개; 휠체어 번호 포함 |
| 광주예술의전당 대극장 (GWJ) | `gwangju/inventory.json` | 일반 1,501개 + 휠체어 W1~W16, 합계 1,517개 |
| 성남아트센터 오페라하우스 (SNM) | `seongnam/ranges.json` | 일반·발코니 1층 1,110 / 2층 404 / 3층 224개와 별도 장애인석 1~18; 3층 총량 충돌 있음 |
| 계명아트센터 (DGU) | `daegu/ranges.json` | 1층 1,216(O구역 112 포함) / 2층 373 / 3층 346, 합계 1,935개 |

위 숫자는 전사된 번호 개수다. 시설의 홍보상 총정원이나 해당 시즌의 판매 좌석 수를 대신하지 않는다. 원본과 총량이 맞지 않는 경우 미확인 좌석을 만들어 채우지 않는다.

## 부산 드림씨어터

- 공식 좌석도 페이지: https://www.dreamtheatre.co.kr/DREAM/DREAMTHEATRE/SEATINGMAP
- 1층: https://www.dreamtheatre.co.kr/Contents/Images/Sub/img_seating_1F.png
- 2층: https://www.dreamtheatre.co.kr/Contents/Images/Sub/img_seating_2F.png
- 3층: https://www.dreamtheatre.co.kr/Contents/Images/Sub/img_seating_3F.png
- 2024년 킹키부츠 공연: https://www.dreamtheatre.co.kr/Performance/Performance/Detail?num=99

`floors[].seats`에 `zone`, `row`, `no`를 한 좌석씩 보존했다. 1층은 일반 1,016개·휠체어 12개, 2층은 일반 392개·휠체어 6개, 3층은 일반 280개다. 열마다 시작·끝번호와 결번이 다르므로 단일 최솟값·최댓값으로 보간하지 말고 목록 전체를 비교한다.

기존 알라딘의 공연장 전사 데이터를 공식 층별 이미지와 대조한 결과이며 알라딘의 계정·관극 기록을 복사한 것이 아니다. 공식 도면에는 별도 OP 명칭·번호 목록이 없고 2024 공연의 OP 개방 확정 근거도 확보하지 못했다. 이를 OP 미운영 확정이라고 바꾸거나 임의 OP 번호를 추가하지 않는다.

공식 그림의 1층 11/12열 사이와 2층 7/8열 사이 가로통로는 번호 없는 빈 행으로 보존한다. 1층 25열 중앙 음향부스와 2층 7열 휠체어 자리도 번호 사이의 공간을 보존한다.

## 광주예술의전당 대극장

- 공식 좌석도 이미지: https://gjart.gwangju.go.kr/sites/gjart/ko/images/sub/img_seatinfo_big.png
- 공식 XLS 다운로드: https://gjart.gwangju.go.kr/srv/download?M_BCODE=gjartdwon&M_BNUM=598&M_SYSCODE=gjart&p_oper=bbs
- 보존 원본: `gwangju/official-seatmap.png`, `gwangju/official-seatmap.xls`

`numbered`는 공식 XLS의 실제 번호 셀을 전사한 1,501개 목록이다. 각 항목의 `sourceCell`은 원본 시트의 행·열 좌표를 보존한다. `wheelchairs`에는 원본의 W1~W16 표기와 셀 좌표를 별도로 남겼다.

- 1층: 가·나·다·라·마 구역. 일반 1,086개와 휠체어 16개로 안내 총 1,102석에 대응한다. 다 구역은 22열까지만 있고 23·24열은 없다.
- 2층: **바·사·아·자·차 다섯 구역**, 1~9열의 일반 번호 415개다. 바·차 구역의 뒤쪽 짧은 열도 원본 번호만 보존한다.

원본에 없는 층·구역·열·번호나 OP 목록은 추가하지 않는다. 현재 공식 구조는 2024 공연의 판매 여부를 입증하지 않으므로 다른 시즌의 판매 정책을 자동으로 적용하지 않는다.

## 성남아트센터 오페라하우스

- 공식 좌석도 페이지: https://www.snart.or.kr/main/content/view.do?sn=62
- 1층: https://www.snart.or.kr/main/images/sub/seat/2021_11_04_154610.jpg
- 2층: https://www.snart.or.kr/main/images/sub/seat/2021_11_04_154720.jpg
- 3층: https://www.snart.or.kr/main/images/sub/seat/2021_11_04_154731.jpg
- 공식 다운로드: https://www.snart.or.kr/main/images/down/seat_01_3.zip
- 보존 원본: `seongnam/official-1f.jpg`, `official-2f.jpg`, `official-3f.jpg`

`floors[].ranges`는 양 끝을 포함하는 번호 범위다. `rows`는 공식 열번호이며, `rowSentinel:1`은 원래 열번호가 없는 L/R 발코니를 기존 저장 형식으로 식별하는 내부 값이다. 새로운 공식 1열이 있다는 뜻이 아니다. A/B/C는 기존 선택 UI의 구역명이며 공식 도면의 번호는 한 열 안에서 구역을 넘어 연속한다.

- 1층 장애인석은 뒷편에 별도로 번호 1~18이 표시된다. 일반 24열의 연장으로 간주하지 않는다.
- 2층 A/C 5열은 없다. B 8~10열은 16~31번이며 32·33번을 추가하지 않는다.
- 2층 가로 분리 공간은 5/6열과 8/9열 사이에 두며, 없는 A/C 5열을 임의로 만들지 않는다.
- 3층 A/C 3열은 없고, 4열은 A 1~7·C 42~48번으로 실제 존재한다. B는 1~4열만 있으며 L1~L6/R1~R6 발코니를 별도로 보존한다.

3층 전체 ZIP의 표제에는 정원 272석이 적혀 있다. 웹 도면, ZIP 그림과 [성남문화재단 좌석 명세 XLS](https://www.snart.or.kr/rental/other/attach_down.do?sq=10&key=C8E889B4C0)의 실제 번호는 중앙 188석과 발코니 36석, 총 224석으로 일치한다. 회색 사석 46곳도 이 224석에 포함된다. **48석 차이는 3층 표제와 번호 목록 사이에 있으며**, 정원 산입 근거와 해당 번호·위치는 공개 자료에서 확인되지 않았다. 층별 표제의 합계는 1,804석이고 [시설 공고](https://www.seongnam.go.kr/bbs010101/405254)의 전체 정원 1,808석과는 별도로 4석 차이가 있다.

공식 도면은 Orchestra PIT를 표시하며 그림과 좌석 명세 XLS 모두 OP 좌석 번호를 제공하지 않는다.

## 계명아트센터

- 공식 좌석도 페이지: https://cms.kmu.ac.kr/kmuartcenter/13483/subview.do
- 공식 원본 이미지: https://cms.kmu.ac.kr/sites/kmuartcenter/contents/images/000001/%EC%A2%8C%EC%84%9D%EB%B0%B0%EC%B9%98%EB%8F%84_%EC%88%98%EC%A0%95_%EB%B3%B5%EC%82%AC.jpg
- 2025 킹키부츠 상품: https://ticket.interpark.com/OtherSite/Ticket/Ticket_GoodsInfo.asp?Ca=01011&GroupCode=24016393
- 보존 원본: `daegu/official-seatmap.jpg`

`selectableZoneRanges[층][구역][열]`의 `[첫번호, 끝번호]`는 양 끝을 포함한다. 없는 열 키는 번호 좌석이 없는 열이다. 이 필드명은 당시 6연 조사의 선택 범위를 뜻하며, 공용 극장 구조와 공연별 운영 정책을 같은 것으로 만들기 위한 명칭이 아니다.

- 1층 A/B/D/E는 24열까지 있으나 **C는 23열까지만** 있다. C24는 중앙 빈 공간이다.
- 1층 A/E 8열은 8석이다. C 2·4·6·8·10열은 12번까지만 있고 나머지 실제 C열은 13번까지 있다.
- 2·3층 L/R은 1열 1~3번, 2열 4~11번이다. 2열 번호를 1부터 다시 만들지 않는다.
- 2층 B/D 7열은 1~7번이다. 3층 A/E 7열은 1~7번, B/D 6열은 1~7번·7열은 1~5번이다. 3층 C7은 없다.

O구역 1~4열은 각각 1~25·1~27·1~29·1~31번으로 총 112개다. [2021년에 공개된 1층 도면 사본](https://carpe-diem-fk.tistory.com/13)과 현재 공식 번호도에 같은 열과 번호가 표시된다. 두 시즌의 관극 기록은 공통 원본에서 이 112석을 선택할 수 있다. `sourceOnlyZoneRanges`는 과거에 OP를 별도로 전사한 fixture 필드명이다.

별도로 확인한 C블록 짝수열 13번 부재 공지는 2026 상품 26001713의 공지다. 이를 2025 공연 공지라고 표시하지 않는다. 현재 공식 극장도의 번호 대조 근거와 시즌별 운영 공지의 연도를 구분한다.

- [7연 2026 공식 상품](https://nol.yanolja.com/ticket/products/26001713)은 OP블록 시야 제한을 명시하므로 7연은 공식 도면의 O구역 112개를 사용한다.
- 같은 공지는 객석 구조 변경으로 1층 C 2·4·6·8·10열이 12번까지라고 명시한다. 현재 공식 번호 목록은 이 공지와 일치하지만, 변경 적용일과 2025년 해당 다섯 좌석의 존재 여부는 별도 확인되지 않았다. 따라서 6연의 당시 구조까지 완전히 검증했다고 보고하지 않는다. 미확인 13번 다섯 개를 추정해서 만들지 않는다.

## 공유 원본과 시즌 정책

7연 여수·전주·용인도 같은 카탈로그를 사용한다. 시설 번호표와 공연별 OP 근거는 각 극장 자료에 기록했다.

- [여수 GS칼텍스 예울마루 대극장](yeosu/README.md) — 1,021석, 7연 OP 73석 포함.
- [전주 한국소리문화의전당 모악당](jeonju/README.md) — 확인된 고정석 2,036석. 7연 OP 개방 미확인.
- [용인포은아트홀](yongin/README.md) — 1,525석, 7연 OP 74석 포함.

이번에 통합한 공연장의 물리 좌석은 `venues/seat-maps.js` 한 곳에만 등록한다. 작품/시즌 파일은 `venueSeatMap(극장코드, OP포함여부, 당시표시명)`으로 원본을 참조한다. OP를 제외하는 경우에도 일반 좌석 행/좌석 객체는 원본 참조를 유지한다. 계정·시즌의 관극 기록은 이 카탈로그에 들어가지 않는다.

- BSQ: 엘리자벳과 6연 블루스퀘어의 일반석은 동일 원본이다. 엘리자벳은 OP 제외, 6연은 기존 확인 OP 72개를 포함하며 후원사 표시명이 다르다. [2024년 시설 기술자료](https://ticketimage.interpark.com/TicketImage/bluesquare/musical_hall_skill2021.pdf#page=3)는 OP 정원 76석을 표기하며, 차이 4석의 번호와 위치는 미확인이다.
- CLT: 7연 샤롯데씨어터 원본을 그대로 이동했다.
- GMH: 기존 6연 김해 원본을 그대로 이동했다. 번호·통로·무번호 휠체어 위치를 새로 조사하거나 변경하지 않았다.
- BSN/GWJ/SNM/DGU: 공식 번호 목록을 대조한 공통 원본을 6·7연이 함께 참조한다.
- 고양·세종 및 나머지 지방 입력의 추가 정비는 이번 묶음에 포함하지 않았다. 알라딘은 계속 보류 상태이며 준비용 파일과 기록 경로는 변경하지 않았다.

## 비교 기준

제품 테스트는 JSON의 전체 좌석 또는 모든 포함 범위를 확장한 집합을 공용 카탈로그와 비교할 수 있다. 일부 앞·뒤 경계번호가 맞거나 총합만 같다는 이유로 전수 일치를 대신하지 않는다. 내부 저장 키를 공식 구역·열·번호로 바꿀 때도 공식 표기 자체를 새로 만들어서는 안 된다.

김해와 세종은 이번 네 극장 묶음에 포함하지 않았다. 이 문서와 fixture는 운영 DB·관극 기록을 변경하지 않으며, 커밋·배포 완료를 뜻하지 않는다.

## 세종예술의전당 대공연장

[킹키부츠 6연 공연 페이지](https://www.sjac.or.kr/base/nrr/performance/read?menuLevel=2&menuNo=76&performanceNo=432)의 [공식 좌석배치도](https://www.sjac.or.kr/storage/ck/2024/11/ohjQtgh8IxQwuXXik1Bx.jpg)는 번호가 표시된 1층 704석(일반 622석, OP 62석, BOX 1·2 각 10석)과 2층 일반 316석을 그린다. OP 3개 열은 ‘추후오픈’으로 표기되어 있으며 실제 개방은 확인되지 않았다. 1층 19열과 휠체어석 W1–W11, 2층 BOX 3·4는 공연 이미지에 표시되지 않는다. 6연 배치에는 이미지에 표시된 번호와 위치를 적용하며, 기존 기록의 좌석 ID와 표시명은 공통 원본으로 계속 조회할 수 있다.

[공식 층별 좌석도](https://www.sjac.or.kr/base/contents/view?contentsNo=54&menuLevel=2&menuNo=92)와 [엑셀 배치번호수정(최종)](https://www.sjac.or.kr/download/BASIC_ATTACH?storageNo=1235)에서 확인한 공통 원본 `SEJ`는 1층 726석(OP 62석·박스 20석·휠체어석 11석 포함), 2층 320석(박스 4석 포함)이다. 시설 정원은 참고 정보로 기록하며 공연 배치의 검증 판정에는 사용하지 않는다.

[2025년 2월 극장기술정보](https://www.sjac.or.kr/template/resources/file/%EA%B7%B9%EC%9E%A5%EA%B8%B0%EC%88%A0%EC%A0%95%EB%B3%B4_%EC%84%B8%EC%A2%85%EC%98%88%EC%88%A0%EC%9D%98%EC%A0%84%EB%8B%B9_250221.pdf#page=3)의 정원 1,063석은 1층 일반 670석·OP 62석·휠체어석 11석과 2층 320석으로 구성된다. 최종 도면에서 1층 일반은 A 164석·B 305석·C 164석·박스 20석으로 총 653석이다. **17석 차이는 모두 1층 일반 정원에서 발생한다.** OP·휠체어석·2층은 각각 일치한다.

[비상대피 도면](https://www.sjac.or.kr/template/resources/file/%EB%B9%84%EC%83%81%EC%8B%9C%EC%B6%9C%EA%B5%AC.pdf#page=1) 및 엑셀의 이전 탭에는 최종 도면보다 A·C구역 앞 네 열에 각각 한 석씩 더 있다. 1층 표제와 번호 개수는 751 대 734에서 743 대 726으로 각각 8씩 줄었고, 차이 17석은 두 판본에 공통이다. 가족실과 콘솔에는 좌석번호나 정원이 표기되지 않아 17석의 산입 근거와 번호·열·위치는 미확인이다.

## 2026-12-16 추가 대조

- **블루스퀘어**. 2024년 6연 등급도 사본은 회색 표시까지 포함해 OP 19+24+29=72석을 그리며, 현재 6연이 이 배열을 사용한다. 극장 설치도의 기본 OP 76석과 자막 구성 51석은 참고값이다. [설치도 12~13쪽](https://ticketimage.interpark.com/TicketImage/bluesquare/musical_hall_plan2021.pdf#page=12) · [6연 등급도 사본](https://memobeat.tistory.com/entry/%EB%AE%A4%EC%A7%80%EC%BB%AC-%ED%82%B9%ED%82%A4%EB%B6%80%EC%B8%A0-%EB%B8%94%EB%A3%A8%EC%8A%A4%ED%80%98%EC%96%B4-%EC%8B%A0%ED%95%9C%EC%B9%B4%EB%93%9C%ED%99%80)
- **김해 마루홀**. 전당은 2층 292석과 휠체어석 6곳, 재단은 2층 293석을 안내한다. 2021 기술자료도 6곳을 명시하고 좌석도에는 5곳이 표시된다. 여섯 번째 위치를 식별할 수 있는 운영사 접근성 도면이 필요하다. [전당 시설 소개](https://gasc.ghct.or.kr/content/info01) · [재단 시설 소개](https://www.ghct.or.kr/content/intro06_02) · [2021 기술자료](https://gasc.ghct.or.kr/file/downloadn?realname=%EB%A7%88%EB%A3%A8%ED%99%80_%EB%AC%B4%EB%8C%80%EA%B8%B0%EA%B3%84%ED%98%84%ED%99%A9.pdf&savename=maru_down01.pdf#page=3)
- **성남 오페라하우스**. 공식 대관세칙의 하우스석 20개는 1층에 있다. 7연 등급도는 3층의 개별 번호를 표시하지 않는다. 48석 차이의 판정에는 재단의 3층 번호별 객석대장과 정원 산식이 필요하다. [대관세칙 5쪽](https://www.snart.or.kr/upload/down/33.%EA%B3%B5%EC%97%B0%EC%9E%A5%EB%8C%80%EA%B4%80%EC%84%B8%EC%B9%99.pdf#page=5) · [7연 등급도](https://ticketimage.interpark.com/Play/ITM/Data/Modify/2025/9/2025091917114960.jpg)
- **대구 계명아트센터**. 2024년과 2025년 9월 게시 도면 사본은 같은 이미지이며 C 2·4·6·8·10열 13번을 모두 표시한다. 6연 공지는 OP 운영을 확인해 준다. 7연 공지는 구조 변경을 명시한다. 사본 게시일로 구조 변경일이나 2025년 1월 배치를 확정할 수 없어 당시 예매도 또는 극장의 날짜가 적힌 개정 도면이 필요하다. [2025년 게시 도면 사본](https://art.happyuj.com/wp-content/uploads/2025/09/%EA%B3%84%EB%AA%85%EC%95%84%ED%8A%B8%EC%84%BC%ED%84%B0-%EC%A2%8C%EC%84%9D%EB%B0%B0%EC%B9%98%EB%8F%84.jpg) · [6연 공지](https://ticketimage.interpark.com/Play/ITM/Data/Modify/2024/11/2024111910232761.jpg) · [7연 공지](https://nol.yanolja.com/ticket/products/26001713)
- **샤롯데씨어터**. 개막 직전 `2511` 공식 번호도에서 1층 A 0열 12~14번과 C 0열 31~33번, B OP 15~29번, B 일반 홀수열 15~29번을 확인했다. 2층의 7/8열 사이에 가로통로가 있다. 1층 735석과 2층 516석을 등록했다. `2605` 번호도는 OP 30번도 표시한다. 7연은 개막 직전 판본을 적용하고 OP 개방은 당시 예매 공지로 확인했다. [2511 번호도](https://www.charlottetheater.co.kr/images/stage/img_seat_map_2511.jpg) · [2605 번호도](https://www.charlottetheater.co.kr/images/stage/img_seat_map_2605.jpg) · [7연 개막 공지](https://tickets.interpark.com/contents/notice/detail/12626)
