"""
Gapminder 데이터 (정적·안정) — 버블/비스웜/choropleth/인구스트림 공용
=================================================================
plotly 공개 데이터셋(1952~2007, 대륙·기대수명·1인당GDP·인구) 하나로
4개 작품 데이터를 만든다. (World Bank API 502 장애 대체)
"""
import os, json, certifi
from io import StringIO
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
import requests, pandas as pd

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "output", "data")
def save(n, o): json.dump(o, open(os.path.join(OUT, n), "w", encoding="utf-8"), ensure_ascii=False); print("  ✓", n)

KO = {"Africa": "아프리카", "Americas": "아메리카", "Asia": "아시아", "Europe": "유럽", "Oceania": "오세아니아"}
URL = "https://raw.githubusercontent.com/plotly/datasets/master/gapminderDataFiveYear.csv"

txt = requests.get(URL, timeout=40).text
df = pd.read_csv(StringIO(txt)).rename(columns={"pop": "population"})
print("  rows", len(df), "years", df.year.min(), "~", df.year.max())

# 1) Gapminder 버블/비스웜 (최신년 2007)
d07 = df[df.year == 2007]
countries = [{"name": r.country, "region": KO.get(r.continent, r.continent),
              "gdppc": round(r.gdpPercap), "life": round(r.lifeExp, 1), "pop": int(r.population)}
             for r in d07.itertuples()]
countries.sort(key=lambda c: c["pop"], reverse=True)
save("gapminder.json", {"source": "Gapminder / plotly (2007)", "year": 2007, "countries": countries})
print("  · 국가", len(countries))

# 2) choropleth (국가명 키, 1인당 GDP)
save("choropleth.json", {"indicator": "1인당 GDP (US$, 2007)", "source": "Gapminder (2007)",
                         "values": {r.country: round(r.gdpPercap) for r in d07.itertuples()}})

# 3) 인구 스트림그래프 (대륙별, 1952~2007)
g = df.groupby(["continent", "year"])["population"].sum().reset_index()
series = []
for cont in ["Asia", "Africa", "Americas", "Europe", "Oceania"]:
    sub = g[g.continent == cont].sort_values("year")
    series.append({"region": KO[cont], "values": [{"year": int(r.year), "pop": int(r.population)} for r in sub.itertuples()]})
save("pop_stream.json", {"source": "Gapminder / plotly", "series": series})
print("  · 대륙", len(series))
print("DONE")
