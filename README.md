# 데이터, 다시 보기 — 실데이터 시각화 갤러리

> "수상작 시각화 기법을, 샘플이 아닌 **실제 기업·공공 데이터**로 다시 그린다."
> 영감: [vis.hwpark.net](https://vis.hwpark.net/) · **Information is Beautiful Awards** 수상작을 레퍼런스로.
> 각 작품은 하나의 질문에 답하고, 원작을 크레딧으로 밝힌다.

`index.html` 을 열면 **20개 작품**의 쇼케이스 갤러리가 나온다. 카드를 누르면 헤드라인·손주석·서사를 갖춘 전체 스토리 페이지로 이동한다. (여는 법은 아래 [갤러리 보기](#갤러리-보기))

---

## 작품 목록 (20)

각 작품은 D3(+ Observable Plot)로 렌더링되며, 데이터는 `output/data/*.json` 에서 상대경로로 불러온다.

| 기법 | 작품 | 데이터 | 원안 크레딧 |
|------|------|--------|------|
| Animated Bubble | 시간을 재생하면 | Gapminder 55년 | Gapminder — Hans Rosling |
| Voronoi | 인류의 61%는 아시아에 | 세계 인구 | What are your chances (SCMP, 2024) |
| Du Bois 방사형 막대 | 인구는 아시아에, 부는 서구에 | 대륙 소득격차 | On Upward Mobility (Pudding, 2023 Gold) |
| Connected Scatter | 대부분은 위로, 몇몇은 거꾸로 | 소득×수명 55년 | Myth of the Criminal Immigrant (2018 Silver) |
| Point Map | 지구는 쉬지 않는다 | USGS 지진 | And the Earth Shakes (2023 Silver) |
| Force Network | 국경의 그물 | 국경 인접 | Zoonotic Web (2024 Gold) |
| 방사형 Dendrogram | 가장 굵은 가지 | 대륙→국가 | The Collapse of Insects (2023 Gold) |
| Sankey | 인류의 절반은 한 줄기에 | 대륙→소득그룹 | HR Cross Functional Mobility (2023 Bronze) |
| Arc Flow Map | 하늘길, 세 곳에서 빛나다 | 항공 노선 | Bussed Out (2018 Gold) |
| Stacked Bars | 아시아가 쌓아 올린 반세기 | 대륙 인구 | India's Electoral Journey (2024) |
| Hexbin | 점을 모으면 보이는 것 | 지진 밀도 | kepler.gl (2018 Gold) |
| Bump | 대장주 자리가 뒤집혔다 | KRX 성장률 순위 | Thunder Roads (2022 Gold) |
| Choropleth | 부의 지도 | 세계 소득 | Moody's Office Vacancies (2024 Gold) |
| Bubble | 부유할수록 오래 산다 | 개발지표 | Gapminder — Hans Rosling |
| Beeswarm | 세계는 고르지 않다 | 국가 소득 분포 | This is a Teenager (2024 Gold) |
| Streamgraph | 아시아가 부풀어 오른다 | 세계 인구 | Coins (2018 Silver) |
| Treemap | 두 회사가 시장의 절반을 | KRX 시가총액 | Map of the Market (Wattenberg, 1998) |
| Line (log) | 반도체는 갈아탔고, 검색은 제자리 | KRX 수정주가 | 원안 |
| Heatmap | 코스피의 리듬 | KOSPI | 원안 |
| Multi-line | 무엇에 넣었어야 했나 | 글로벌 자산 | 원안 |

데이터 출처: **KRX · USGS · World Bank · Gapminder · OpenFlights · 서울 열린데이터**

---

## 폴더 구조

두 계층으로 나뉜다. **`site/` = 갤러리(보는 것)**, **`src/` = 데이터를 만드는 파이썬(빌드).**

```
portfolio-viz/
├─ index.html            # 쇼케이스 갤러리 (여기서 시작)
├─ site/                 # 작품 갤러리 (D3)
│  ├─ story_*.html       #   작품별 스토리 페이지 (20)
│  ├─ pieces/*.js        #   작품별 D3 렌더러 (20) — d3 는 esm.sh CDN 사용
│  ├─ css/tokens.css     #   디자인 토큰
│  └─ js/tooltip.js      #   공용 툴팁
├─ output/
│  └─ data/*.json        # 갤러리가 읽는 가공 데이터 (파이썬이 생성)
├─ src/                  # 데이터 빌드 & 원본 파이썬 스크립트
│  ├─ data/*.py          #   공개 데이터 → output/data/*.json 변환
│  ├─ flagship_A_krx_marketmap.py      # KRX 트리맵 (키 불필요)
│  ├─ gallery_G1_stock_growth.py       # KRX 성장 라인 (키 불필요)
│  ├─ gallery_G2_kospi_heatmap.py      # KOSPI 히트맵 (키 불필요)
│  ├─ flagship_B_ttareungyi_flowmap.py # 따릉이 (데이터 필요)
│  └─ flagship_C_dart_financials.py    # DART 재무 (인증키 필요)
└─ requirements.txt
```

`output/data/` 의 JSON 이 저장소에 포함돼 있어, **파이썬을 돌리지 않아도 갤러리는 바로 열린다.** 파이썬은 데이터를 새로 뽑거나 갱신할 때만 필요하다.

---

## 갤러리 보기

`index.html` 은 JSON 을 상대경로 `fetch` 로 불러오므로 `file://` 이 아니라 **로컬 서버**로 열어야 한다:

```bash
python -m http.server 8000
# 브라우저에서 http://localhost:8000  접속
```

### 웹에 공개 (GitHub Pages)
1. 이 폴더를 GitHub 저장소로 push
2. Settings → Pages → Branch: `main` / root(`/`) 선택
3. `https://<아이디>.github.io/portfolio-viz/` 에서 공개 갤러리 완성

모든 경로가 상대경로라 서브디렉터리(`/portfolio-viz/`) 배포에서도 그대로 동작한다. d3 는 CDN(esm.sh)에서 로드된다.

---

## 데이터 다시 빌드하기 (선택)

키 없이 되는 KRX·KOSPI 데이터부터:

```bash
# 1) 가상환경 (⚠️ OneDrive 밖 로컬 경로에 만들 것 — 아래 주의사항 참고)
python3 -m venv ~/venvs/viz && source ~/venvs/viz/bin/activate

# 2) 설치
pip install -r requirements.txt

# 3) 키 없이 되는 것부터
python src/flagship_A_krx_marketmap.py
python src/gallery_G1_stock_growth.py
python src/gallery_G2_kospi_heatmap.py
```

### ⚠️ macOS + OneDrive 주의사항 (실제로 겪은 것)

1. **가상환경(.venv)을 OneDrive 폴더 안에 만들지 말 것.**
   클라우드 동기화가 패키지 파일을 지연 로딩해서 `import pandas` 조차
   `TimeoutError: [Errno 60]` 로 실패한다. venv 는 `~/venvs/` 같은 **로컬 경로**에.
2. **SSL 인증서 오류(`certificate verify failed`)** 가 나면 —
   각 스크립트 상단에 이미 `os.environ.setdefault("SSL_CERT_FILE", certifi.where())`
   를 넣어 두어 자동 해결된다. 그래도 안 되면 터미널에서:
   ```bash
   export SSL_CERT_FILE=$(python -c "import certifi;print(certifi.where())")
   ```

### 데이터/키가 필요한 파이썬 작품

**따릉이 흐름 지도**
1. **대여이력** (특정 월 하나면 충분, 파일이 큼)
   → [서울 열린데이터광장 OA-15182](https://data.seoul.go.kr/dataList/OA-15182/F/1/datasetView.do)
2. **대여소 좌표** → [OA-13252](https://data.seoul.go.kr/dataList/OA-13252/F/1/datasetView.do)
3. 두 CSV 를 `data/` 에 저장 → `pip install pydeck` → `python src/flagship_B_ttareungyi_flowmap.py`
   ※ CSV 헤더명은 연도마다 다르다. 스크립트 상단 `COLS` 딕셔너리만 맞추면 된다.

**DART 상장사 재무 스토리**
1. [opendart.fss.or.kr](https://opendart.fss.or.kr/) 회원가입 → **인증키 신청**(무료, 즉시 발급)
2. 키 지정 후 실행:
   ```bash
   pip install opendartreader
   export DART_API_KEY=발급받은40자리키
   python src/flagship_C_dart_financials.py
   ```

---

## 더 확장하려면 (아이디어)
- **지하철 승하차 리지라인** · [서울 지하철 승하차 OA-12914](https://data.seoul.go.kr/dataList/OA-12914/S/1/datasetView.do)
- **아파트 실거래가 지도(hexbin)** · [국토부 실거래가 OpenAPI](https://www.data.go.kr/data/15057511/openapi.do)
- **무역 chord diagram** · KOSIS / 관세청 무역통계

---

**만든이** 정송윤 · 서울시립대 공간정보공학 · [github.com/mself8](https://github.com/mself8)
**스택** D3 · Observable Plot · Python · pandas · FinanceDataReader · OpenDART
