// ============================================================
// N6 — 세계 개발지표 버블 (Gapminder 오마주, Observable Plot)
// x=1인당GDP(로그) · y=기대수명 · 크기=인구 · 색=대륙
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";

const COLOR = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };

export function renderBubble(el, data, opts = {}) {
  const c = data.countries;
  const labelSet = new Set(c.slice(0, 6).map(d => d.name));       // 인구 상위 6
  const kor = c.find(d => /Korea, Rep|South Korea|Korea/.test(d.name));
  if (kor) labelSet.add(kor.name);
  const labels = c.filter(d => labelSet.has(d.name));

  const chart = Plot.plot({
    width: 1000, height: 560, marginLeft: 54, marginBottom: 42, marginRight: 16, marginTop: 16,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: {
      type: "log", domain: [200, 90000], label: "1인당 GDP (US$, 로그 눈금) →",
      ticks: [200, 1000, 5000, 20000, 80000], tickFormat: d => d >= 1000 ? `${d / 1000}천` : d, grid: true,
    },
    y: { domain: [37, 84], label: "↑ 기대수명 (세)", grid: true },
    r: { type: "sqrt", range: [2, 46] },
    color: { domain: Object.keys(COLOR), range: Object.values(COLOR), legend: !opts.thumb },
    marks: [
      Plot.dot(c, {
        x: "gdppc", y: "life", r: "pop", fill: "region", fillOpacity: 0.62, stroke: "white", strokeWidth: 0.6,
        sort: { channel: "r", order: "descending" },
        title: d => `${d.name} · ${d.region}\n1인당 GDP  $${d.gdppc.toLocaleString()}\n기대수명  ${d.life}세\n인구  ${(d.pop / 1e6).toFixed(1)}백만`,
        tip: opts.thumb ? false : { fontSize: 13 },
      }),
      Plot.text(labels, { x: "gdppc", y: "life", text: "name", dy: -2, fontWeight: 600, fontSize: 11, fill: "#22262d", stroke: "white", strokeWidth: 3, paintOrder: "stroke" }),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text, [aria-label='x-axis'] line, [aria-label='y-axis'] line").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
