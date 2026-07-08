// ============================================================
// N9 — 세계 인구 흐름 (Observable Plot, 스트림그래프)
// 대륙별 인구 1952~2007. offset:wiggle 로 유기적 흐름.
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";

const COLOR = { "아시아": "#e8590c", "아프리카": "#2f9e44", "아메리카": "#d6336c", "유럽": "#1c6dd0", "오세아니아": "#7048e8" };

export function renderStream(el, data, opts = {}) {
  const rows = [];
  for (const s of data.series) for (const p of s.values) rows.push({ region: s.region, year: p.year, pop: p.pop });

  const chart = Plot.plot({
    width: 1000, height: 520, marginTop: 12, marginBottom: 34, marginLeft: 20, marginRight: 20,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: { label: null, tickFormat: "d", ticks: 6 },
    y: { axis: null },
    color: { domain: Object.keys(COLOR), range: Object.values(COLOR), legend: !opts.thumb },
    marks: [
      Plot.areaY(rows, {
        x: "year", y: "pop", z: "region", fill: "region",
        offset: "wiggle", order: Object.keys(COLOR), curve: "catmull-rom",
        fillOpacity: 0.92, stroke: "white", strokeWidth: 0.6,
        title: d => `${d.region}\n${d.year}: 인구 ${d.pop}`,
        tip: opts.thumb ? false : { fontSize: 13 },
      }),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text, [aria-label='x-axis'] line").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
