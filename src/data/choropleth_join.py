"""choropleth: topojson 국가(numeric id) ↔ Gapminder 값 매칭"""
import os, json

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data")
gap = json.load(open(os.path.join(OUT, "gapminder.json")))["countries"]
val = {c["name"]: c["gdppc"] for c in gap}
topo = json.load(open(os.path.join(OUT, "countries-110m.json")))
geoms = topo["objects"]["countries"]["geometries"]

# topojson 이름 → gapminder 이름 별칭
ALIAS = {
    "United States of America": "United States", "Dem. Rep. Congo": "Congo, Dem. Rep.",
    "Congo": "Congo, Rep.", "South Korea": "Korea, Rep.", "North Korea": "Korea, Dem. Rep.",
    "Slovakia": "Slovak Republic", "Czechia": "Czech Republic", "Bosnia and Herz.": "Bosnia and Herzegovina",
    "Côte d'Ivoire": "Cote d'Ivoire", "Yemen": "Yemen, Rep.", "Palestine": "West Bank and Gaza",
    "Egypt": "Egypt, Arab Rep.", "Iran": "Iran, Islamic Rep.", "Russia": "Russian Federation",
    "Venezuela": "Venezuela, RB", "Syria": "Syrian Arab Republic", "Kyrgyzstan": "Kyrgyz Republic",
    "Laos": "Lao PDR", "Vietnam": "Vietnam", "Macedonia": "Macedonia, FYR", "Myanmar": "Myanmar",
    "Dominican Rep.": "Dominican Republic", "Central African Rep.": "Central African Republic",
    "Eq. Guinea": "Equatorial Guinea", "Solomon Is.": "Solomon Islands", "Timor-Leste": "Timor-Leste",
}

def norm(s): return s.lower().replace(".", "").replace(",", "").replace("'", "").replace("-", " ").strip()
valn = {norm(k): v for k, v in val.items()}

byId, matched, unmatched = {}, 0, []
for g in geoms:
    nm = g.get("properties", {}).get("name", "")
    v = None
    if nm in ALIAS and ALIAS[nm] in val: v = val[ALIAS[nm]]
    elif nm in val: v = val[nm]
    elif norm(nm) in valn: v = valn[norm(nm)]
    if v is not None:
        byId[str(g["id"])] = v; matched += 1
    elif nm not in ("Antarctica",):
        unmatched.append(nm)

json.dump({"indicator": "1인당 GDP (US$, 2007)", "source": "Gapminder (2007)", "byId": byId},
          open(os.path.join(OUT, "choropleth.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(f"✓ choropleth.json  matched {matched}/{len(geoms)}")
print("  unmatched(top):", ", ".join(sorted(unmatched)[:30]))
