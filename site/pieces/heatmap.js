// ============================================================
// E3 — KOSPI 월별 수익률 히트맵 (Observable Plot)
// 선택적 극단값 라벨 + 우측 이벤트 주석 + 한국식 빨강↑/파랑↓
// ============================================================
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";

const MONTHS = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

const ANNOS = [
  { year: 2020, text: "← 코로나 쇼크 (3월 −11.7%)", color: "#1c6dd0" },
  { year: 2022, text: "← 금리인상 약세장", color: "#1c6dd0" },
  { year: 2026, text: "← AI 광풍→급변 (+30·−19%)", color: "#c92a2a" },
];

export function renderHeatmap(el, data, opts = {}) {
  const rows = data.rows;
  const years = data.years;
  const strong = rows.filter(r => Math.abs(r.ret) >= 8);

  const chart = Plot.plot({
    width: 1000, height: 40 + years.length * 44,
    marginTop: 34, marginLeft: 46, marginRight: 214, marginBottom: 10,
    style: { fontFamily: "Pretendard, sans-serif", fontSize: "13px", background: "transparent" },
    x: { domain: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], tickFormat: m => MONTHS[m - 1], axis: "top", label: null },
    y: { domain: years, tickFormat: y => `${y}`, label: null },
    color: { type: "linear", domain: [-15, 0, 15], range: ["#1c6dd0", "#f4f2ec", "#e03131"], clamp: true },
    marks: [
      Plot.cell(rows, {
        x: "month", y: "year", fill: "ret", inset: 1.5, rx: 3,
        title: d => `${d.year}년 ${d.month}월\n수익률 ${d.ret}%`,
        tip: opts.thumb ? false : { fontSize: 13 },
      }),
      // 극단값만 직접 라벨
      Plot.text(strong, {
        x: "month", y: "year",
        text: d => (d.ret > 0 ? "+" : "") + d.ret.toFixed(0),
        fill: d => Math.abs(d.ret) >= 10 ? "#fff" : "#2a2a2a", fontWeight: 700, fontSize: 11,
      }),
      // 우측 이벤트 주석 (행 정렬)
      Plot.text(ANNOS, {
        x: () => 12, dx: 30, y: "year", text: "text", textAnchor: "start",
        fill: "color", fontWeight: 600, fontSize: 11.5,
      }),
    ],
  });
  chart.classList.add("chart");
  if (opts.thumb) chart.querySelectorAll("text").forEach(e => e.remove());
  el.replaceChildren(chart);
  return chart;
}
