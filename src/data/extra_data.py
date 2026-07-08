"""
신규 작품용 추가 데이터 (정적·무키)
- gapminder_ts.json : 국가별 1952~2007 시계열 (연결 산점도용)
- income_flow.json  : 대륙→소득그룹 흐름 (Sankey용)
- flights.json      : 항공 노선 상위 (Arc OD 흐름지도용, OpenFlights)
"""
import os, json, certifi
from io import StringIO
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
import requests, pandas as pd

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data")
def save(n, o): json.dump(o, open(os.path.join(OUT, n), "w", encoding="utf-8"), ensure_ascii=False); print("  ✓", n)
KO = {"Africa": "아프리카", "Americas": "아메리카", "Asia": "아시아", "Europe": "유럽", "Oceania": "오세아니아"}

# ── Gapminder 시계열 ──────────────────────────
gm = pd.read_csv(StringIO(requests.get(
    "https://raw.githubusercontent.com/plotly/datasets/master/gapminderDataFiveYear.csv", timeout=40).text)).rename(columns={"pop": "population"})
ts = []
for name, g in gm.groupby("country"):
    g = g.sort_values("year")
    ts.append({"name": name, "region": KO.get(g.continent.iloc[0], g.continent.iloc[0]),
               "values": [{"year": int(r.year), "gdppc": round(r.gdpPercap), "life": round(r.lifeExp, 1), "pop": int(r.population)} for r in g.itertuples()]})
save("gapminder_ts.json", {"source": "Gapminder / plotly (1952~2007)", "countries": ts})

# ── 소득 흐름 (대륙 → 소득그룹, 2007 인구) ──────
d07 = gm[gm.year == 2007]
def bracket(v):
    return "저소득 (<$2k)" if v < 2000 else "중저소득 ($2–8k)" if v < 8000 else "중고소득 ($8–25k)" if v < 25000 else "고소득 (>$25k)"
agg = {}
for r in d07.itertuples():
    agg[(KO.get(r.continent, r.continent), bracket(r.gdpPercap))] = agg.get((KO.get(r.continent, r.continent), bracket(r.gdpPercap)), 0) + int(r.population)
regions = ["아시아", "아프리카", "아메리카", "유럽", "오세아니아"]
brs = ["저소득 (<$2k)", "중저소득 ($2–8k)", "중고소득 ($8–25k)", "고소득 (>$25k)"]
nodes = [{"name": n} for n in regions + brs]
idx = {n: i for i, n in enumerate(regions + brs)}
links = [{"source": idx[reg], "target": idx[br], "value": round(v / 1e6)} for (reg, br), v in agg.items() if v > 0]
save("income_flow.json", {"source": "Gapminder (2007)", "nodes": nodes, "links": links})

# ── 항공 노선 (OpenFlights) ───────────────────
try:
    base = "https://raw.githubusercontent.com/jpatokal/openflights/master/data/"
    ap = pd.read_csv(StringIO(requests.get(base + "airports.dat", timeout=40).text), header=None,
                     names=["id", "name", "city", "country", "iata", "icao", "lat", "lon", "alt", "tz", "dst", "tzdb", "type", "src"])
    coord = {r.iata: (round(r.lon, 3), round(r.lat, 3)) for r in ap.itertuples() if isinstance(r.iata, str) and len(r.iata) == 3}
    rt = pd.read_csv(StringIO(requests.get(base + "routes.dat", timeout=40).text), header=None,
                     names=["airline", "aid", "src", "srcid", "dst", "dstid", "code", "stops", "eq"])
    pair = rt.groupby(["src", "dst"]).size().reset_index(name="cnt")
    routes = []
    for r in pair.itertuples():
        if r.src in coord and r.dst in coord and r.src != r.dst:
            s, e = coord[r.src], coord[r.dst]
            routes.append({"s_lon": s[0], "s_lat": s[1], "e_lon": e[0], "e_lat": e[1], "cnt": int(r.cnt)})
    routes.sort(key=lambda x: x["cnt"], reverse=True)
    save("flights.json", {"source": "OpenFlights", "count": len(routes), "routes": routes[:500]})
except Exception as e:
    print("flights FAIL", repr(e)[:120])
print("DONE")
