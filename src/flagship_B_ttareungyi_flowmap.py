"""
대표작 B — 서울 따릉이 OD 흐름 지도 (Origin-Destination Flow Map)
================================================================
출발 대여소 → 도착 대여소의 이동을 deck.gl ArcLayer 곡선으로 그려
"서울의 자전거가 어디서 어디로 흐르는가"를 지도 위에 시각화한다.

[데이터 준비]  (둘 다 서울 열린데이터광장, 무료 · 로그인 후 다운로드)
  1) 대여이력:  https://data.seoul.go.kr/dataList/OA-15182/F/1/datasetView.do
       → 특정 월 CSV 하나면 충분 (파일이 크다). data/ 폴더에 저장.
       필요한 컬럼: 출발 대여소번호, 도착 대여소번호  (파일마다 헤더명이 다를 수 있음)
  2) 대여소 좌표:  https://data.seoul.go.kr/dataList/OA-13252/F/1/datasetView.do
       → 대여소번호 · 위도 · 경도.  data/ 폴더에 저장.

[설치]  pip install pydeck pandas
[실행]  python src/flagship_B_ttareungyi_flowmap.py
        -> output/B_ttareungyi_flowmap.html

※ CSV 헤더명은 연도마다 조금씩 다르다. 아래 COLS 딕셔너리만 네 파일에 맞게 고치면 된다.
※ 한글 CSV는 보통 인코딩이 cp949(euc-kr) 이다. 오류나면 ENCODING을 바꿔라.
"""

import os
import pandas as pd
import pydeck as pdk

# ── 파일 경로 & 컬럼 매핑 (네 CSV에 맞게 수정) ───────────────────────
DATA = os.path.join(os.path.dirname(__file__), "..", "data")
HISTORY_CSV = os.path.join(DATA, "따릉이_대여이력.csv")   # OA-15182
STATION_CSV = os.path.join(DATA, "따릉이_대여소.csv")     # OA-13252
ENCODING = "cp949"

COLS = {
    "start_id": "출발대여소번호",   # 대여이력의 출발 대여소 컬럼명
    "end_id":   "도착대여소번호",   # 대여이력의 도착 대여소 컬럼명
    "st_id":    "대여소번호",       # 대여소 파일의 ID 컬럼명
    "lat":      "위도",
    "lon":      "경도",
}
TOP_N = 400          # 상위 N개 OD 쌍만 (너무 많으면 지도가 뭉갬)
OUT = os.path.join(os.path.dirname(__file__), "..", "output", "B_ttareungyi_flowmap.html")


def load_od():
    hist = pd.read_csv(HISTORY_CSV, encoding=ENCODING, low_memory=False)
    st = pd.read_csv(STATION_CSV, encoding=ENCODING)
    st = st[[COLS["st_id"], COLS["lat"], COLS["lon"]]].dropna()
    st.columns = ["sid", "lat", "lon"]

    od = (hist.groupby([COLS["start_id"], COLS["end_id"]])
              .size().reset_index(name="cnt"))
    od.columns = ["start", "end", "cnt"]
    od = od[od["start"] != od["end"]]                 # 같은 대여소 반납 제외
    od = od.nlargest(TOP_N, "cnt")

    # 좌표 붙이기
    od = od.merge(st.rename(columns={"sid": "start", "lat": "s_lat", "lon": "s_lon"}), on="start")
    od = od.merge(st.rename(columns={"sid": "end", "lat": "e_lat", "lon": "e_lon"}), on="end")
    return od


def build(od):
    cmax = od["cnt"].max()
    od["norm"] = (od["cnt"] / cmax)
    od["w"] = 1 + od["norm"] * 8

    arc = pdk.Layer(
        "ArcLayer", data=od,
        get_source_position=["s_lon", "s_lat"],
        get_target_position=["e_lon", "e_lat"],
        get_source_color=[28, 109, 208, 160],     # 파랑(출발)
        get_target_color=[224, 49, 49, 200],      # 빨강(도착)
        get_width="w", pickable=True, auto_highlight=True,
    )
    view = pdk.ViewState(latitude=37.55, longitude=126.99, zoom=11, pitch=45)
    deck = pdk.Deck(
        layers=[arc], initial_view_state=view,
        map_provider="carto", map_style="light",
        tooltip={"text": "이동량: {cnt}건"},
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    deck.to_html(OUT, notebook_display=False)
    print(f"✓ 저장: {os.path.abspath(OUT)}  (상위 {len(od)}개 경로)")


if __name__ == "__main__":
    for p in (HISTORY_CSV, STATION_CSV):
        if not os.path.exists(p):
            raise SystemExit(f"✗ 데이터 없음: {p}\n   파일 상단 [데이터 준비] 안내를 참고해 다운로드하세요.")
    print("따릉이 대여이력 집계 중...")
    od = load_od()
    build(od)
