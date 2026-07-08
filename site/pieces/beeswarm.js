// ============================================================
// N10 — 국가 소득 분포 비스웜 (Observable Plot, dodge)
// x=1인당 GDP(로그), 크기=인구, 색=대륙. 세계 불평등의 분포.
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";

const COLOR = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };

export function renderBeeswarm(el, data, opts = {}) {
  const c = data.countries;
  const chart = Plot.plot({
    width: 1000, height: 360, marginTop: 10, marginBottom: 44, marginLeft: 16, marginRight: 16,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: {
      type: "log", domain: [200, 90000], label: "1인당 GDP (US$, 로그 눈금) →",
      ticks: [200, 500, 1000, 2000, 5000, 10000, 20000, 50000], tickFormat: d => d >= 1000 ? `${d / 1000}천` : d, grid: true,
    },
    r: { type: "sqrt", range: [2.5, 26] },
    color: { domain: Object.keys(COLOR), range: Object.values(COLOR), legend: !opts.thumb },
    marks: [
      Plot.dot(c, Plot.dodgeY({ anchor: "middle", padding: 1.4 }, {
        x: "gdppc", r: "pop", fill: "region", fillOpacity: 0.78,
        stroke: "white", strokeWidth: 0.5, sort: { channel: "r", order: "descending" },
        title: d => `${d.name}\n${d.gdppc} · ${d.region}\n인구 ${d.pop / 1e6}백만`,
        tip: opts.thumb ? false : { fontSize: 13 },
      })),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text, [aria-label='x-axis'] line").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
