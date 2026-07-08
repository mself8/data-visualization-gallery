"""
대표작 C — 한국 상장사 재무 스토리 (DART 전자공시)
====================================================
실제 상장기업의 매출액·영업이익·영업이익률을 여러 해에 걸쳐 비교한다.

[필요한 것]  무료 DART 인증키 1개 (5분)
  1) https://opendart.fss.or.kr/ 접속 → 회원가입
  2) '인증키 신청/관리' → 오픈API 인증키 신청 → 메일로 40자리 키 수령
  3) 아래 방법 중 하나로 키 지정:
       - 터미널:  export DART_API_KEY=발급받은키   (권장)
       - 또는 이 파일 API_KEY 변수에 직접 붙여넣기

[설치]  pip install opendartreader plotly pandas

[실행]  python src/flagship_C_dart_financials.py
        -> output/C_dart_financials.html 생성
"""

import os
import pandas as pd
import plotly.graph_objects as go
from plotly.subplots import make_subplots

# ── 설정 ─────────────────────────────────────────────────────────
API_KEY = os.environ.get("DART_API_KEY", "")   # 또는 여기 "40자리키" 직접 입력

COMPANIES = ["네이버", "카카오", "삼성전자", "SK하이닉스", "LG에너지솔루션"]
YEARS = [2019, 2020, 2021, 2022, 2023]
OUT = os.path.join(os.path.dirname(__file__), "..", "output", "C_dart_financials.html")

ACCOUNTS = ["매출액", "영업이익"]   # DART 주요계정 명칭


def won_to_int(s):
    """'258,935,494,000,000' → 258935494000000 (억원 아닌 원 단위)"""
    try:
        return int(str(s).replace(",", "").strip())
    except (ValueError, AttributeError):
        return None


def fetch():
    import OpenDartReader
    dart = OpenDartReader(API_KEY)
    rows = []
    for corp in COMPANIES:
        for year in YEARS:
            try:
                fs = dart.finstate(corp, year)          # 단일회사 주요계정(연결)
            except Exception as e:
                print(f"  ! {corp} {year} 조회 실패: {e}")
                continue
            if fs is None or len(fs) == 0:
                continue
            # 연결재무제표(CFS) 우선, 없으면 전체
            for acc in ACCOUNTS:
                sub = fs[fs["account_nm"] == acc]
                if len(sub) == 0:
                    continue
                val = won_to_int(sub.iloc[0]["thstrm_amount"])
                if val is not None:
                    rows.append({"회사": corp, "연도": year, "계정": acc,
                                 "금액_조원": val / 1e12})
            print(f"  · {corp} {year} 수집 완료")
    return pd.DataFrame(rows)


def build(df):
    piv = df.pivot_table(index=["회사", "연도"], columns="계정",
                         values="금액_조원").reset_index()
    piv["영업이익률"] = piv["영업이익"] / piv["매출액"] * 100

    fig = make_subplots(
        rows=1, cols=2,
        subplot_titles=("매출액 추이 (조원)", "영업이익률 추이 (%)"),
        horizontal_spacing=0.12,
    )
    palette = ["#03C75A", "#FEE500", "#1428A0", "#EA002C", "#A50034"]
    for i, corp in enumerate(COMPANIES):
        d = piv[piv["회사"] == corp].sort_values("연도")
        c = palette[i % len(palette)]
        fig.add_trace(go.Scatter(x=d["연도"], y=d["매출액"], name=corp,
                                 mode="lines+markers", line=dict(color=c, width=3),
                                 legendgroup=corp), row=1, col=1)
        fig.add_trace(go.Scatter(x=d["연도"], y=d["영업이익률"], name=corp,
                                 mode="lines+markers", line=dict(color=c, width=3),
                                 legendgroup=corp, showlegend=False), row=1, col=2)

    fig.update_layout(
        title="<b>한국 대표 기업의 성장과 수익성</b>  <span style='font-size:13px;color:#888'>· 출처: DART 전자공시</span>",
        template="plotly_white", font=dict(family="Pretendard, sans-serif", size=13),
        height=560, hovermode="x unified",
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    fig.write_html(OUT, include_plotlyjs="cdn")
    print(f"\n✓ 저장: {OUT}")


if __name__ == "__main__":
    if not API_KEY:
        raise SystemExit("✗ DART_API_KEY 가 없습니다. 파일 상단 안내를 참고해 키를 지정하세요.")
    print("DART에서 재무데이터 수집 중...")
    df = fetch()
    if df.empty:
        raise SystemExit("✗ 수집된 데이터가 없습니다. 회사명/연도를 확인하세요.")
    build(df)
