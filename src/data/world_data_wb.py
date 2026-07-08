"""World Bank 섹션 재수집 (재시도·타임아웃 강화)"""
import os, json, time, certifi
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
import requests

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data")
def save(name, obj):
    json.dump(obj, open(os.path.join(OUT, name), "w", encoding="utf-8"), ensure_ascii=False)
    print("  ✓", name)

WB = "https://api.worldbank.org/v2"
def wb(path, per_page=400, **q):
    q.update(format="json", per_page=per_page)
    for attempt in range(4):
        try:
            j = requests.get(f"{WB}/{path}", params=q, timeout=60).json()
            return j[1] if isinstance(j, list) and len(j) > 1 else []
        except Exception as e:
            print(f"    retry {attempt+1} ({path}): {repr(e)[:50]}"); time.sleep(2)
    return []

REGION_KO = {"East Asia & Pacific": "동아시아·태평양", "Europe & Central Asia": "유럽·중앙아시아",
    "Latin America & Caribbean ": "중남미", "Latin America & Caribbean": "중남미",
    "Middle East & North Africa": "중동·북아프리카", "North America": "북미", "South Asia": "남아시아",
    "Sub-Saharan Africa ": "사하라이남 아프리카", "Sub-Saharan Africa": "사하라이남 아프리카"}

# 국가 메타
iso3_region, iso3_name = {}, {}
for c in wb("country"):
    if c["region"]["value"] == "Aggregates": continue
    iso3_region[c["id"]] = c["region"]["value"]; iso3_name[c["id"]] = c["name"]
print(f"  · 국가 {len(iso3_region)}")

# Gapminder
def idx(ind):
    return {d["countryiso3code"]: d["value"] for d in wb(f"country/all/indicator/{ind}", per_page=400, date="2022") if d["value"] is not None}
gdp, life, pop = idx("NY.GDP.PCAP.CD"), idx("SP.DYN.LE00.IN"), idx("SP.POP.TOTL")
rows = [{"name": iso3_name.get(i, i), "iso3": i, "region": REGION_KO.get(iso3_region[i], iso3_region[i]),
         "gdppc": round(gdp[i]), "life": round(life[i], 1), "pop": int(pop[i])}
        for i in gdp if i in iso3_region and i in life and i in pop]
save("gapminder.json", {"source": "World Bank (2022)", "year": 2022, "countries": rows})
print(f"  · gapminder {len(rows)}개국")

# choropleth
iso = requests.get("https://raw.githubusercontent.com/lukes/ISO-3166-Countries-with-Regional-Codes/master/all/all.json", timeout=40).json()
iso3_num = {c["alpha-3"]: int(c["country-code"]) for c in iso}
values = {str(iso3_num[r["iso3"]]): r["gdppc"] for r in rows if r["iso3"] in iso3_num}
save("choropleth.json", {"indicator": "1인당 GDP (US$, 2022)", "source": "World Bank", "values": values})
topo = requests.get("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json", timeout=40).content
open(os.path.join(OUT, "countries-110m.json"), "wb").write(topo); print("  ✓ countries-110m.json")

# 지역 인구 흐름
codes = {"EAS": "동아시아·태평양", "ECS": "유럽·중앙아시아", "LCN": "중남미", "MEA": "중동·북아프리카",
         "NAC": "북미", "SAS": "남아시아", "SSF": "사하라이남 아프리카"}
raw = wb("country/" + ";".join(codes) + "/indicator/SP.POP.TOTL", per_page=800, date="1960:2023")
byreg = {}
for d in raw:
    if d["value"] is None: continue
    byreg.setdefault(d["country"]["id"], {})[int(d["date"])] = int(d["value"])
series = [{"region": ko, "values": [{"year": y, "pop": byreg[code][y]} for y in sorted(byreg[code])]}
          for code, ko in codes.items() if code in byreg]
save("pop_stream.json", {"source": "World Bank", "series": series})
print(f"  · pop_stream {len(series)}개 지역")
print("DONE")
