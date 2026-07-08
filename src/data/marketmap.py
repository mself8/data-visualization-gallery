"""
데이터 파이프 (E1) — 시가총액 마켓맵
====================================
KRX 상위 N개 상장사의 시가총액·등락률을 JSON으로. 집중도 통계 포함.
출력: output/data/marketmap.json
"""
import os, json, certifi
import FinanceDataReader as fdr

os.environ.setdefault("SSL_CERT_FILE", certifi.where())
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data", "marketmap.json")
TOP_N = 45


def main():
    krx = fdr.StockListing("KRX").dropna(subset=["Marcap", "Name", "Market"])
    krx = krx[krx["Marcap"] > 0]
    top = krx.nlargest(TOP_N, "Marcap")
    comps = [{"name": r.Name, "market": r.Market,
              "jo": round(r.Marcap / 1e12, 1), "ret": round(float(r.ChagesRatio), 2)}
             for r in top.itertuples()]
    total = round(sum(c["jo"] for c in comps), 0)
    top2 = round(sum(c["jo"] for c in comps[:2]) / total * 100, 0)
    top5 = round(sum(c["jo"] for c in comps[:5]) / total * 100, 0)
    out = {"source": "KRX / FinanceDataReader", "n": len(comps),
           "total_jo": total, "top2_share": top2, "top5_share": top5,
           "companies": comps}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"✓ 저장: {os.path.abspath(OUT)}")
    print(f"  상위{len(comps)} 합 {total:.0f}조 · 삼성+SK={top2:.0f}% · 상위5={top5:.0f}%")


if __name__ == "__main__":
    print("KRX 상장목록 로딩...")
    main()
