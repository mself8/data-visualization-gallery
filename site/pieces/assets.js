// ============================================================
// N8 — 글로벌 자산 5년 비교 (Observable Plot, 멀티라인)
// 2021=100 정규화. 비트코인·금·S&P500·코스피·원달러.
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";
import * as d3 from "https://esm.sh/d3@7";

const COLOR = { "비트코인": "#f7931a", "금": "#c99a06", "S&P500": "#1c6dd0", "코스피": "#e03131", "원/달러": "#2f9e44" };
const parse = d3.utcParse("%Y-%m");
const fmtMonth = d3.utcFormat("%Y-%m");

export function renderAssets(el, data, opts = {}) {
  const rows = [];
  for (const s of data.series) for (const p of s.values) rows.push({ name: s.name, t: parse(p.t), v: p.v });
  const last = data.series.map(s => ({ name: s.name, final: s.final, t: parse(s.values.at(-1).t), v: s.values.at(-1).v }));

  const chart = Plot.plot({
    width: 1000, height: 540, marginTop: 20, marginRight: 128, marginBottom: 34, marginLeft: 48,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: { type: "utc", label: null, ticks: d3.utcYear.every(1), tickFormat: "%y" },
    y: { label: "지수 (2021=100)", labelAnchor: "top", grid: true },
    color: { domain: Object.keys(COLOR), range: Object.values(COLOR) },
    marks: [
      Plot.ruleY([100], { stroke: "#c9ccd3", strokeDasharray: "3,3" }),
      Plot.line(rows, { x: "t", y: "v", z: "name", stroke: "name", strokeWidth: 2.4, curve: "catmull-rom", title: d => `${d.name}\n${fmtMonth(d.t)}: ${d.v}`, tip: opts.thumb ? false : { fontSize: 13 } }),
      Plot.text(last, { x: "t", y: "v", text: d => `${d.name} ${d.final}`, dx: 8, textAnchor: "start", dy: d => ({ "비트코인": -9, "금": 10, "S&P500": 1 }[d.name] || 0), fill: d => COLOR[d.name], fontWeight: 700, fontSize: 12 }),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text, [aria-label='x-axis'] line, [aria-label='y-axis'] line").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
