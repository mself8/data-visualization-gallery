"""
통합 데이터 파이프 (다양한 무키 소스) — 세계/글로벌 작품용
==========================================================
USGS 지진 · World Bank 개발지표 · ISO매핑 · 세계지도 topojson · FDR 자산
→ output/data/*.json  (각 섹션 독립 try/except: 부분 성공 허용)
"""
import os, json, certifi
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
import requests

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data")
os.makedirs(OUT, exist_ok=True)
def save(name, obj):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False)
    print(f"  ✓ {name}")

WB = "https://api.worldbank.org/v2"
def wb(path, **q):
    q.setdefault("format", "json"); q.setdefault("per_page", 20000)
    j = requests.get(f"{WB}/{path}", params=q, timeout=40).json()
    return j[1] if isinstance(j, list) and len(j) > 1 else []

# ── 1) USGS 지진 ─────────────────────────────
try:
    j = requests.get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson", timeout=30).json()
    quakes = []
    for f in j["features"]:
        c = f["geometry"]["coordinates"]; p = f["properties"]
        if p.get("mag") is None: continue
        quakes.append({"lon": round(c[0], 3), "lat": round(c[1], 3),
                       "depth": round(c[2], 1), "mag": round(p["mag"], 1),
                       "place": (p.get("place") or "")[:60]})
    save("earthquakes.json", {"source": "USGS (최근 30일, 규모 2.5+)", "count": len(quakes), "quakes": quakes})
except Exception as e:
    print("USGS FAIL", repr(e)[:120])

# ── 2) World Bank 국가 메타(대륙/소득) ────────
iso3_region, iso3_name = {}, {}
try:
    for c in wb("country"):
        if c["region"]["value"] == "Aggregates": continue
        iso3_region[c["id"]] = c["region"]["value"]
        iso3_name[c["id"]] = c["name"]
    print(f"  · WB 국가 {len(iso3_region)}개")
except Exception as e:
    print("WB-country FAIL", repr(e)[:120])

REGION_KO = {
    "East Asia & Pacific": "동아시아·태평양", "Europe & Central Asia": "유럽·중앙아시아",
    "Latin America & Caribbean ": "중남미", "Latin America & Caribbean": "중남미",
    "Middle East & North Africa": "중동·북아프리카", "North America": "북미",
    "South Asia": "남아시아", "Sub-Saharan Africa ": "사하라이남 아프리카",
    "Sub-Saharan Africa": "사하라이남 아프리카",
}

# ── 3) Gapminder (1인당GDP·기대수명·인구, 2022) ─
try:
    def idx(ind):
        return {d["countryiso3code"]: d["value"] for d in wb(f"country/all/indicator/{ind}", date="2022") if d["value"] is not None}
    gdp = idx("NY.GDP.PCAP.CD"); life = idx("SP.DYN.LE00.IN"); pop = idx("SP.POP.TOTL")
    rows = []
    for iso in gdp:
        if iso in iso3_region and iso in life and iso in pop:
            rows.append({"name": iso3_name.get(iso, iso), "iso3": iso,
                         "region": REGION_KO.get(iso3_region[iso], iso3_region[iso]),
                         "gdppc": round(gdp[iso]), "life": round(life[iso], 1), "pop": int(pop[iso])})
    save("gapminder.json", {"source": "World Bank (2022)", "year": 2022, "countries": rows})
    print(f"  · gapminder {len(rows)}개국")
except Exception as e:
    print("gapminder FAIL", repr(e)[:120])

# ── 4) choropleth: iso3→numeric + 세계지도 ─────
try:
    iso = requests.get("https://raw.githubusercontent.com/lukes/ISO-3166-Countries-with-Regional-Codes/master/all/all.json", timeout=30).json()
    iso3_num = {c["alpha-3"]: int(c["country-code"]) for c in iso}
    values = {}
    for r in json.load(open(os.path.join(OUT, "gapminder.json")))["countries"]:
        num = iso3_num.get(r["iso3"])
        if num: values[str(num)] = r["gdppc"]
    save("choropleth.json", {"indicator": "1인당 GDP (US$, 2022)", "source": "World Bank", "values": values})
    topo = requests.get("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json", timeout=30).content
    open(os.path.join(OUT, "countries-110m.json"), "wb").write(topo)
    print("  ✓ countries-110m.json")
except Exception as e:
    print("choropleth FAIL", repr(e)[:120])

# ── 5) FDR 글로벌 자산 (5년 정규화) ────────────
try:
    import FinanceDataReader as fdr
    ASSETS = {"BTC/USD": "비트코인", "GC=F": "금", "US500": "S&P500", "KS11": "코스피", "USD/KRW": "원/달러"}
    series = []
    for sym, name in ASSETS.items():
        s = fdr.DataReader(sym, "2021-01-01")["Close"].dropna()
        m = (s / s.iloc[0] * 100).resample("ME").last()
        series.append({"name": name, "final": round(float(m.iloc[-1])),
                       "values": [{"t": d.strftime("%Y-%m"), "v": round(float(v), 1)} for d, v in m.items()]})
    series.sort(key=lambda x: x["final"], reverse=True)
    save("assets.json", {"source": "FinanceDataReader (2021=100)", "series": series})
except Exception as e:
    print("assets FAIL", repr(e)[:120])

# ── 6) 지역별 인구 흐름 (1960~2023) ────────────
try:
    codes = {"EAS": "동아시아·태평양", "ECS": "유럽·중앙아시아", "LCN": "중남미",
             "MEA": "중동·북아프리카", "NAC": "북미", "SAS": "남아시아", "SSF": "사하라이남 아프리카"}
    raw = wb("country/" + ";".join(codes) + "/indicator/SP.POP.TOTL", date="1960:2023")
    byreg = {}
    for d in raw:
        if d["value"] is None: continue
        byreg.setdefault(d["countryiso3code"], {})[int(d["date"])] = int(d["value"])
    # World Bank returns region iso3 like EAS? use country.id
    byreg2 = {}
    for d in raw:
        if d["value"] is None: continue
        byreg2.setdefault(d["country"]["id"], {})[int(d["date"])] = int(d["value"])
    series = []
    for code, ko in codes.items():
        yrs = byreg2.get(code, {})
        if yrs:
            series.append({"region": ko, "values": [{"year": y, "pop": yrs[y]} for y in sorted(yrs)]})
    save("pop_stream.json", {"source": "World Bank", "series": series})
    print(f"  · pop_stream {len(series)}개 지역")
except Exception as e:
    print("pop_stream FAIL", repr(e)[:120])

print("DONE")
