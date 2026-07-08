"""
대표작 A — 한국 증시 시가총액 지도 (Market Map / Treemap)
=========================================================
KRX 상장사 상위 60개를 '시가총액 크기 = 타일 면적', '최근 등락률 = 색'으로
한눈에 보여준다. (한국식: 빨강=상승, 파랑=하락)  finviz.com 마켓맵 스타일.

데이터: FinanceDataReader → KRX 상장목록 (실시간, API 키 불필요)
실행:   python src/flagship_A_krx_marketmap.py
출력:   output/A_krx_marketmap.html
"""

import os
import certifi
import pandas as pd
import plotly.express as px
import FinanceDataReader as fdr

# macOS에서 urllib SSL 인증서 오류(certificate verify failed) 방지
os.environ.setdefault("SSL_CERT_FILE", certifi.where())

TOP_N = 60
OUT = os.path.join(os.path.dirname(__file__), "..", "output", "A_krx_marketmap.html")


def load():
    krx = fdr.StockListing("KRX")
    krx = krx.dropna(subset=["Marcap", "Name", "Market"])
    krx = krx[krx["Marcap"] > 0].copy()
    top = krx.nlargest(TOP_N, "Marcap").copy()
    top["시총(조원)"] = (top["Marcap"] / 1e12).round(1)
    top["등락률(%)"] = top["ChagesRatio"].round(2)
    top["label"] = top["Name"] + "<br>" + top["시총(조원)"].astype(str) + "조"
    return top


def build(top):
    fig = px.treemap(
        top,
        path=[px.Constant("KRX 전체"), "Market", "label"],
        values="시총(조원)",
        color="등락률(%)",
        color_continuous_scale=["#1c6dd0", "#e9edf2", "#e03131"],  # 파랑↓ · 회색0 · 빨강↑
        color_continuous_midpoint=0,
        custom_data=["Name", "시총(조원)", "등락률(%)"],
    )
    fig.update_traces(
        marker=dict(cornerradius=4, line=dict(width=1, color="white")),
        texttemplate="%{label}",
        textfont=dict(family="Pretendard, sans-serif", size=13),
        hovertemplate="<b>%{customdata[0]}</b><br>시가총액 %{customdata[1]}조원<br>등락률 %{customdata[2]}%<extra></extra>",
    )
    fig.update_layout(
        title=dict(
            text="<b>한국 증시 시가총액 지도</b>  "
                 "<span style='font-size:13px;color:#888'>상위 60개 기업 · 타일=시총, 색=최근 등락률 · 출처: KRX/FinanceDataReader</span>",
            x=0.5, xanchor="center",
        ),
        margin=dict(t=64, l=8, r=8, b=8),
        font=dict(family="Pretendard, sans-serif"),
        coloraxis_colorbar=dict(title="등락률<br>(%)", ticksuffix="%", len=0.7),
        height=680,
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    fig.write_html(OUT, include_plotlyjs="cdn", full_html=True)
    fig.write_image(OUT.replace(".html", ".png"), width=1200, height=680, scale=2)
    print(f"✓ 저장: {os.path.abspath(OUT)}")
    print(f"  기업 {len(top)}개 · 시총합 {top['시총(조원)'].sum():.0f}조원")


if __name__ == "__main__":
    print("KRX 상장목록 로딩 중...")
    top = load()
    build(top)
