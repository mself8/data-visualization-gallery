"""
갤러리 G2 — KOSPI 월별 수익률 히트맵
====================================
연도(행) × 월(열) 격자에 KOSPI 월간 등락률을 색으로 표현한다.
'언제가 좋았고 나빴는가'의 계절성/사건(코로나 등)을 한눈에.

데이터: FinanceDataReader (KOSPI 지수 KS11, API 키 불필요)
실행:   python src/gallery_G2_kospi_heatmap.py
출력:   output/G2_kospi_heatmap.html (+ .png)
"""

import os
import certifi
import numpy as np
import pandas as pd
import plotly.graph_objects as go
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())

OUT = os.path.join(os.path.dirname(__file__), "..", "output", "G2_kospi_heatmap.html")
MONTHS = ["1월", "2월", "3월", "4월", "5월", "6월",
          "7월", "8월", "9월", "10월", "11월", "12월"]


def load():
    idx = fdr.DataReader("KS11", "2015-01-01")["Close"]
    monthly = idx.resample("ME").last()
    ret = monthly.pct_change().mul(100)
    df = ret.to_frame("ret").dropna()
    df["연도"] = df.index.year
    df["월"] = df.index.month
    piv = df.pivot(index="연도", columns="월", values="ret").sort_index(ascending=False)
    piv = piv.reindex(columns=range(1, 13))
    return piv


def build(piv):
    z = piv.values
    text = np.where(np.isnan(z), "", np.vectorize(lambda v: f"{v:+.1f}")(z))
    fig = go.Figure(go.Heatmap(
        z=z, x=MONTHS, y=[str(y) for y in piv.index],
        text=text, texttemplate="%{text}", textfont=dict(size=11),
        colorscale=[[0, "#1c6dd0"], [0.5, "#f4f6f8"], [1, "#e03131"]],
        zmid=0, zmin=-15, zmax=15,
        colorbar=dict(title="월수익률<br>(%)", ticksuffix="%"),
        hovertemplate="%{y}년 %{x}<br>수익률 %{z:.2f}%<extra></extra>",
        xgap=2, ygap=2,
    ))
    fig.update_layout(
        title=dict(text="<b>KOSPI 월별 수익률 히트맵</b>  "
                        "<span style='font-size:13px;color:#888'>빨강=상승, 파랑=하락 · 출처: KRX/FinanceDataReader</span>",
                   x=0.5, xanchor="center"),
        template="plotly_white", font=dict(family="Pretendard, sans-serif", size=13),
        xaxis=dict(side="top", tickfont=dict(size=12)),
        yaxis=dict(autorange="reversed"),
        height=560, margin=dict(t=80, l=60, r=40, b=20),
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    fig.write_html(OUT, include_plotlyjs="cdn")
    fig.write_image(OUT.replace(".html", ".png"), width=1100, height=560, scale=2)
    print(f"✓ 저장: {os.path.abspath(OUT)}  ({piv.shape[0]}개년 x 12개월)")


if __name__ == "__main__":
    print("KOSPI 지수 로딩 중...")
    piv = load()
    build(piv)
