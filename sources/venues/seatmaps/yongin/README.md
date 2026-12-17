# 용인포은아트홀 좌석 근거

2025년 1월 재개관 이후 객석은 1,525석이다. 용인문화재단 좌석 안내와 배치번호 XLSX의 정원이 일치한다. XLSX는 2025년 4월 8일 갱신본이며 7연 용인 공연은 2025년 12월 6~7일이었다. [용인시 재개관 보도자료](https://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=20250319132737293) · [용인문화재단 좌석배치도](https://www.yicf.or.kr/PageContent.do?menuNo=010000&subMenuNo=010600&tempParam1=&thirdMenuNo=010601) · [7연 공식 예매 페이지](https://nol.yanolja.com/ticket/products/25013886)

| 층 | 일반 | 발코니 | OP | 휠체어 | 합계 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1층 | 1,065 | 0 | 74 | 10 | 1,149 |
| 2층 | 346 | 24 | 0 | 6 | 376 |
| 총계 | 1,411 | 24 | 74 | 16 | 1,525 |

웹 배치 이미지에서 빈칸으로 보이는 유보석은 공식 XLSX에 실제 번호가 있다. 1층 B 13열의 1·2·18~21번, B 14열의 1~4·20·21번, 2층 E 5열의 1·2·14·15번이 해당하며, 층별 일반 좌석 수에 포함된다. 휠체어석은 XLSX의 장1~장16으로 구분한다. [1층 공식 이미지](https://www.yicf.or.kr/upload/ckeditor/1737443239788/0121_%ED%8F%AC%EC%9D%80%EC%95%84%ED%8A%B8%ED%99%80_1%EC%B8%B5.JPG) · [2층 공식 이미지](https://www.yicf.or.kr/upload/ckeditor/1737443253172/0121_%ED%8F%AC%EC%9D%80%EC%95%84%ED%8A%B8%ED%99%80_2%EC%B8%B5.JPG) · [공식 XLSX 다운로드](https://www.yicf.or.kr/commons/main/file/%EC%9A%A9%EC%9D%B8%ED%8F%AC%EC%9D%80%EC%95%84%ED%8A%B8%ED%99%80%20%EC%A2%8C%EC%84%9D%EB%B0%B0%EC%B9%98%EB%8F%84%20%EB%8B%A4%EC%9A%B4%EB%A1%9C%EB%93%9C.xlsx)

7연 공연의 등급별 배치도는 1층 A·B·C 첫 열보다 앞에 있는 OP 세 열을 VIP 색으로 표시한다. 7연 관극 기록에는 공식 시설 좌석표의 OP 1열 1~23번, 2열 1~24번, 3열 1~27번을 제공한다. [7연 공연 등급별 배치도](https://ticketimage.interpark.com/Play/ITM/Data/Modify/2025/9/2025092210043760.jpg)

`official.xlsx`는 원본 파일이다. `official-cells.json`은 원본의 좌석 셀 1,525개를 `[셀주소, 층, 구역, 열, 좌석번호, 배치열, 원본 셀스타일]`로 전사한 목록이다. 번호 좌석의 스타일은 6·7·15·58이며, 그중 58은 유보석이다. 휠체어석은 스타일 20과 `장` 번호를 사용하고 내부 열값은 0이다. 배치열 1~49는 원본의 B~AX열이다.
