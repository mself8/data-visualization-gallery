"""
갤러리 G1 — 10년 주가 성장 궤적 (한국 대표주)
=============================================
"10년 전(2015년) 각 주식에 100을 넣었다면 지금 얼마?"
수정주가 기준으로 대표 기업들의 장기 성장 배수를 한 화면에서 비교한다.

데이터: FinanceDataReader (수정주가, API 키 불필요)
실행:   python src/gallery_G1_stock_growth.py
출력:   output/G1_stock_growth.html (+ .png)
"""

import os
import math
import certifi
import numpy as np
import pandas as pd
import plotly.graph_objects as go
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())

START = "2015-01-01"
OUT = os.path.join(os.path.dirname(__file__), "..", "output", "G1_stock_growth.html")

# 2015년부터 상장 이력이 있는 대표 기업들
TICKERS = {
    "005930": "삼성전자", "000660": "SK하이닉스", "035420": "NAVER",
    "005380": "현대차", "000270": "기아", "068270": "셀트리온",
    "051910": "LG화학", "105560": "KB금융", "009150": "삼성전기",
}
PALETTE = ["#1428A0", "#EA6D2B", "#03C75A", "#002C5F", "#05141F",
           "#7B2D8E", "#A50034", "#FBB800", "#1A73E8"]


def load():
    series = {}
    for code, name in TICKERS.items():
        df = fdr.DataReader(code, START)
        if df.empty:
            print(f"  ! {name} 데이터 없음, 건너뜀")
            continue
        s = df["Close"].replace(0, np.nan).dropna()
        norm = (s / s.iloc[0] * 100).replace([np.inf, -np.inf], np.nan).dropna()
        series[name] = norm        # 시작값=100 정규화
        print(f"  · {name}: {s.index[0].date()} ~ {s.index[-1].date()} "
              f"→ 최종 {series[name].iloc[-1]:.0f}")
    return series


def build(series):
    fig = go.Figure()
    vmax = max(s.max() for s in series.values())
    print(f"  (정규화 최댓값 확인: {vmax:.0f})")
    # 최종 성장배수 순으로 정렬(범례 가독성)
    order = sorted(series, key=lambda k: series[k].iloc[-1], reverse=True)
    for i, name in enumerate(order):
        s = series[name]
        fig.add_trace(go.Scatter(
            x=s.index, y=s.values, name=f"{name} ({s.iloc[-1]/100:.1f}배)",
            mode="lines", line=dict(width=2.4, color=PALETTE[i % len(PALETTE)]),
            hovertemplate=f"<b>{name}</b><br>%{{x|%Y-%m}}<br>%{{y:.0f}} (시작=100)<extra></extra>",
        ))
    fig.add_hline(y=100, line_dash="dot", line_color="#aaa",
                  annotation_text="시작점(100)", annotation_position="bottom right")
    fig.update_layout(
        title=dict(text="<b>10년 주가 성장 궤적</b>  "
                        "<span style='font-size:13px;color:#888'>2015년 100 투자 시 현재 가치 · 수정주가 · 출처: KRX/FinanceDataReader</span>",
                   x=0.5, xanchor="center"),
        template="plotly_white", font=dict(family="Pretendard, sans-serif", size=13),
        yaxis=dict(title="성장 지수 (시작=100)", type="log",
                   range=[math.log10(60), math.log10(vmax * 1.4)],
                   dtick=1, tickvals=[100, 300, 1000, 3000, 6000],
                   ticktext=["100", "300", "1,000", "3,000", "6,000"]),
        xaxis=dict(title=None), hovermode="closest", height=620,
        legend=dict(orientation="v", x=1.01, y=1, font=dict(size=12)),
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    fig.write_html(OUT, include_plotlyjs="cdn")
    fig.write_image(OUT.replace(".html", ".png"), width=1200, height=620, scale=2)
    print(f"✓ 저장: {os.path.abspath(OUT)}")


if __name__ == "__main__":
    print("주가 데이터 로딩 중...")
    series = load()
    build(series)
