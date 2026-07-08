"""
데이터 파이프 (E3) — KOSPI 월별 수익률
======================================
KOSPI 지수(KS11)의 월별 등락률을 (연,월,값) 행으로 JSON 저장.
출력: output/data/kospi_heatmap.json
"""
import os, json, certifi
import pandas as pd
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data", "kospi_heatmap.json")


def main():
    idx = fdr.DataReader("KS11", "2015-01-01")["Close"]
    ret = idx.resample("ME").last().pct_change().mul(100).dropna()
    rows = [{"year": int(d.year), "month": int(d.month), "ret": round(float(v), 2)}
            for d, v in ret.items()]
    yrs = sorted({r["year"] for r in rows})
    out = {"source": "KRX / FinanceDataReader", "years": yrs, "rows": rows}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"✓ 저장: {os.path.abspath(OUT)}  ({len(rows)}칸, {yrs[0]}~{yrs[-1]})")
    ext = sorted(rows, key=lambda r: r["ret"])
    print("  최악:", ext[:2], "\n  최고:", ext[-2:])


if __name__ == "__main__":
    print("KOSPI 월별 수익률 로딩...")
    main()
