"""
데이터 파이프 (E2) — 10년 월별 성장 궤적
========================================
각 종목의 2015년 초=1.0 기준 월별 누적 성장배수 + 이벤트 구간을 JSON으로.
출력: output/data/growth_series.json
"""
import os, json, certifi
import pandas as pd
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data", "growth_series.json")
START = "2015-01-01"

# 히어로(강조) + 맥락(뮤트)
HERO = ["SK하이닉스", "삼성전기", "삼성전자", "NAVER"]
TICKERS = {
    "005930": "삼성전자", "000660": "SK하이닉스", "009150": "삼성전기",
    "035420": "NAVER", "068270": "셀트리온", "051910": "LG화학",
    "005380": "현대차", "105560": "KB금융",
}
EVENTS = [
    {"label": "코로나 쇼크", "start": "2020-02", "end": "2020-04"},
    {"label": "메모리 겨울", "start": "2022-06", "end": "2023-01"},
    {"label": "AI·HBM 랠리", "start": "2023-02", "end": "2026-07"},
]


def main():
    series = []
    for code, name in TICKERS.items():
        s = fdr.DataReader(code, START)["Close"].dropna()
        base = s.iloc[0]
        m = (s / base).resample("ME").last()
        vals = [{"t": d.strftime("%Y-%m"), "v": round(float(v), 3)}
                for d, v in m.items() if pd.notna(v)]
        series.append({"name": name, "hero": name in HERO,
                       "final": round(float(m.iloc[-1]), 1), "values": vals})
        print(f"  · {name}: {len(vals)}개월, 최종 {m.iloc[-1]:.1f}배")
    series.sort(key=lambda s: s["final"], reverse=True)
    out = {"metric": "2015년 초 대비 누적 성장배수(수정주가)",
           "source": "KRX / FinanceDataReader", "events": EVENTS, "series": series}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("✓ 저장:", os.path.abspath(OUT))


if __name__ == "__main__":
    print("월별 성장 시계열 로딩...")
    main()
