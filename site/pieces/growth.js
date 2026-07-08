// ============================================================
// E2 — 10년 성장 궤적 (Observable Plot)
// 로그축 + 이벤트밴드 + 히어로 위계 + 엔드라벨 + 주석
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";
import * as d3 from "https://esm.sh/d3@7";

const COLOR = { "SK하이닉스": "#1c6dd0", "삼성전기": "#e8590c", "삼성전자": "#2f9e44", "NAVER": "#d6336c" };
const parse = d3.utcParse("%Y-%m");
const fmtMonth = d3.utcFormat("%Y-%m");

export function renderGrowth(el, data, opts = {}) {
  const rows = [];
  for (const s of data.series)
    for (const p of s.values)
      rows.push({ name: s.name, hero: s.hero, t: parse(p.t), v: p.v });

  const heroRows = rows.filter(r => r.hero);
  const muteRows = rows.filter(r => !r.hero);
  const last = data.series.map(s => ({
    name: s.name, hero: s.hero, final: s.final,
    t: parse(s.values.at(-1).t), v: s.values.at(-1).v,
  }));
  const ev = data.events.map(e => ({
    ...e, x1: parse(e.start), x2: parse(e.end),
    mid: new Date((parse(e.start).getTime() + parse(e.end).getTime()) / 2),
  }));

  const chart = Plot.plot({
    width: 1000, height: 560,
    marginTop: 28, marginRight: 150, marginBottom: 34, marginLeft: 52,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: { type: "utc", label: null, grid: false, tickFormat: "%y", ticks: d3.utcYear.every(1) },
    y: {
      type: "log", domain: [0.4, 65], label: "성장배수 (2015=1)", labelAnchor: "top",
      ticks: [0.5, 1, 2, 5, 10, 20, 50], tickFormat: d => d + "배", grid: true,
    },
    color: { domain: Object.keys(COLOR), range: Object.values(COLOR) },
    marks: [
      // 이벤트 배경 밴드
      Plot.rect(ev, { x1: "x1", x2: "x2", y1: 0.4, y2: 65, fill: "#efe9db", fillOpacity: 0.5 }),
      Plot.text(ev, { x: "mid", y: 52, text: "label", fill: "#a58b52", fontWeight: 600, fontSize: 11 }),
      // 기준선
      Plot.ruleY([1], { stroke: "#c9ccd3", strokeDasharray: "3,3" }),
      // 맥락(뮤트) 라인
      Plot.line(muteRows, { x: "t", y: "v", z: "name", stroke: "#c2c6cd", strokeWidth: 1.4, strokeOpacity: 0.75, curve: "catmull-rom" }),
      // 히어로 라인
      Plot.line(heroRows, {
        x: "t", y: "v", z: "name", stroke: "name", strokeWidth: 2.6, curve: "catmull-rom",
        title: d => `${d.name}\n${fmtMonth(d.t)}: ${d.v}배`, tip: opts.thumb ? false : { fontSize: 13 },
      }),
      // 엔드라벨 (직접 라벨 = 범례 대체)
      Plot.text(last, {
        x: "t", y: "v", text: d => `${d.name} ${d.final}배`, dx: 9, textAnchor: "start",
        dy: d => ({ "NAVER": 8, "LG화학": -8, "현대차": -3, "KB금융": 3, "셀트리온": -1 }[d.name] || 0),
        fill: d => COLOR[d.name] || "#9096a0", fontWeight: d => d.hero ? 700 : 500, fontSize: 12,
      }),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text, [aria-label='y-axis'] line, [aria-label='x-axis'] line").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
