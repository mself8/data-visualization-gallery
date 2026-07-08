"""
데이터 파이프 (히어로 N2) — 대장주 누적 성장률 순위 레이스
==========================================================
2015년 초를 기준(=1.0)으로, 매년 말 각 종목의 누적 수익률을 계산하고
그 크기로 순위를 매겨 Bump 차트용 JSON을 만든다.
"시가총액 절대순위"는 KRX 로그인이 필요해져(과거 pykrx 무키 불가) →
검증된 FinanceDataReader 수정주가 기반 '성장률 순위'로 대체(무키).

출력: output/data/growth_rank.json
"""

import os
import json
import certifi
import pandas as pd
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data", "growth_rank.json")
START = "2015-01-01"

# 2015년부터 상장 이력이 있는 대표 대형주 12개
TICKERS = {
    "005930": "삼성전자", "000660": "SK하이닉스", "005380": "현대차",
    "000270": "기아",   "035420": "NAVER",     "068270": "셀트리온",
    "051910": "LG화학",  "005490": "POSCO홀딩스", "006400": "삼성SDI",
    "105560": "KB금융",  "009150": "삼성전기",   "012330": "현대모비스",
}


def load():
    mult = {}
    for code, name in TICKERS.items():
        s = fdr.DataReader(code, START)["Close"].dropna()
        base = s.iloc[0]
        ye = (s / base).resample("YE").last()          # 연말 누적배수
        ye.index = ye.index.year
        mult[name] = ye
        print(f"  · {name}: {ye.index.min()}~{ye.index.max()} 최종 {ye.iloc[-1]:.1f}배")
    return pd.DataFrame(mult)                            # index=연도, cols=회사


def build(df):
    years = [int(y) for y in df.index]
    # 각 연도별 순위(1=최고 성장)
    rank = df.rank(axis=1, ascending=False, method="first")
    series = []
    for name in df.columns:
        vals = []
        for y in df.index:
            m = df.loc[y, name]
            if pd.isna(m):
                continue
            vals.append({"date": int(y), "rank": int(rank.loc[y, name]),
                         "mult": round(float(m), 2)})
        series.append({"name": name, "values": vals,
                       "final_rank": int(rank.iloc[-1][name]),
                       "final_mult": round(float(df.iloc[-1][name]), 1)})
    series.sort(key=lambda s: s["final_rank"])
    out = {
        "metric": "2015년 초 대비 누적 수익률 순위",
        "source": "KRX / FinanceDataReader (수정주가)",
        "years": years,
        "n": len(series),
        "series": series,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"\n✓ 저장: {os.path.abspath(OUT)}")
    print("  최종 순위:", " > ".join(s["name"] for s in series[:5]), "...")


if __name__ == "__main__":
    print("주가 데이터 로딩 중...")
    df = load()
    build(df)
