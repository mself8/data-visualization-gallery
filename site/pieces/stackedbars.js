// ============================================================
// N9c — 반세기, 한 칸씩 쌓은 세계 인구 (D3 누적 막대 타임라인) — hover + 스크롤리텔링
// 연도별(1952~2007) 세계 인구를 대륙 색으로 stacked bar.
// 아시아를 바닥에 두어 팽창을 드러내고, 손주석으로 발견을 지목.
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const COLOR = {
  "아시아": "#e8590c",
  "아프리카": "#2f9e44",
  "아메리카": "#d6336c",
  "유럽": "#1c6dd0",
  "오세아니아": "#7048e8",
};
// 바닥→꼭대기 순서 (아시아를 맨 아래에 깔아 팽창을 강조)
const KEYS = ["아시아", "아프리카", "아메리카", "유럽", "오세아니아"];

// 억 단위 한국어 표기 (38.1→"38억", 9.29→"9.3억", 8.99→"9억", 0.24→"0.2억")
const fmt = v => {
  const e = v / 1e8;
  if (e >= 10) return `${Math.round(e)}억`;
  return `${e.toFixed(1).replace(/\.0$/, "")}억`;
};

export function renderStackedBars(el, data, opts = {}) {
  // ── 연도별 행으로 재구성 ──────────────────────
  const byYear = new Map();
  for (const s of data.series)
    for (const p of s.values) {
      if (!byYear.has(p.year)) byYear.set(p.year, { year: p.year });
      byYear.get(p.year)[s.region] = p.pop;
    }
  const rows = [...byYear.values()].sort((a, b) => a.year - b.year);
  for (const r of rows) for (const k of KEYS) if (r[k] == null) r[k] = 0;
  const years = rows.map(r => r.year);
  const idxOf = new Map(years.map((y, i) => [y, i]));
  const total = r => KEYS.reduce((s, k) => s + r[k], 0);

  const W = 1000, H = 600;
  const m = { t: 54, r: 132, b: 48, l: 60 };

  const x = d3.scaleBand().domain(years).range([m.l, W - m.r])
    .paddingInner(0.24).paddingOuter(0.12);
  const y = d3.scaleLinear().domain([0, 6.4e9]).range([H - m.b, m.t]);
  const bw = x.bandwidth();

  const series = d3.stack().keys(KEYS)(rows);   // series[i].key; series[i][j]=[y0,y1]
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg")
    .attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("font-family", "Pretendard, sans-serif")
    .attr("role", "img")
    .attr("aria-label", "1952~2007년 대륙별 세계 인구 누적 막대 타임라인");

  // ── y 격자 + 눈금 ────────────────────────────
  const yticks = [0, 2e9, 4e9, 6e9];
  const gGrid = svg.append("g");
  gGrid.selectAll("line").data(yticks).join("line")
    .attr("x1", m.l).attr("x2", W - m.r)
    .attr("y1", d => y(d)).attr("y2", d => y(d))
    .attr("stroke", "#e6e2d8").attr("stroke-width", 1);
  const gY = svg.append("g");
  gY.selectAll("text").data(yticks).join("text")
    .attr("x", m.l - 10).attr("y", d => y(d) + 4).attr("text-anchor", "end")
    .attr("font-size", 12).attr("fill", "#9aa0aa")
    .text(d => d === 0 ? "0" : fmt(d));
  gY.append("text")
    .attr("x", m.l - 2).attr("y", m.t - 24).attr("text-anchor", "start")
    .attr("font-size", 11.5).attr("fill", "#9aa0aa").attr("font-weight", 600)
    .text("누적 인구 (명)");

  // ── x 축: 연도 ───────────────────────────────
  const gX = svg.append("g").attr("class", "axis-year")
    .attr("transform", `translate(0,${H - m.b + 6})`);
  gX.selectAll("text").data(years).join("text")
    .attr("x", d => x(d) + bw / 2).attr("text-anchor", "middle")
    .text(d => `'${String(d).slice(2)}`);

  // ── 누적 막대 ────────────────────────────────
  const gBars = svg.append("g");
  const layer = gBars.selectAll("g.layer").data(series).join("g")
    .attr("fill", d => COLOR[d.key])
    .attr("fill-opacity", d => d.key === "아시아" ? 1 : 0.85)   // 주인공만 풀 채도
    .style("transition", "opacity .5s ease");                   // focus() 페이드
  layer.selectAll("rect").data(d => d).join("rect")
    .attr("x", d => x(d.data.year)).attr("width", bw)
    .attr("y", d => y(d[1]))
    .attr("height", d => Math.max(0, y(d[0]) - y(d[1])))
    .attr("stroke", "#faf8f3").attr("stroke-width", 1)   // 배경색 구분선
    .style("cursor", "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      const key = d3.select(this.parentNode).datum().key;
      d3.select(this).attr("stroke", "#16181d").attr("stroke-width", 1.5).attr("fill-opacity", 1);
      tip.show(`<b>${key}</b> · ${d.data.year}\n인구 ${fmt(d.data[key])}`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function () {
      if (!tip) return;
      d3.select(this).attr("stroke", "#faf8f3").attr("stroke-width", 1).attr("fill-opacity", null);
      tip.hide();
    });

  // ── 세그먼트 위치 헬퍼 ───────────────────────
  const seg = (key, yr) => {
    const L = series.find(s => s.key === key)[idxOf.get(yr)];
    return { cx: x(yr) + bw / 2, cy: (y(L[0]) + y(L[1])) / 2, top: y(L[1]) };
  };

  // ── 총계 라벨 (첫·마지막 막대 위) ────────────
  const gTot = svg.append("g");
  [rows[0], rows.at(-1)].forEach(r => {
    gTot.append("text")
      .attr("x", x(r.year) + bw / 2).attr("y", y(total(r)) - 10)
      .attr("text-anchor", "middle")
      .attr("paint-order", "stroke").attr("stroke", "#faf8f3").attr("stroke-width", 3.5)
      .attr("font-size", 13).attr("font-weight", 700).attr("fill", "#16181d")
      .text(fmt(total(r)));
  });

  // ── 대륙 직접 라벨 (2007 막대 오른쪽 = 범례 대체) ─
  const lastRow = rows.at(-1);
  const xBarR = x(lastRow.year) + bw;
  const xLab = W - m.r + 16;
  const labels = KEYS.map(k => {
    const s = seg(k, lastRow.year);
    return { key: k, cy: s.cy, ly: s.cy, pop: lastRow[k] };
  }).sort((a, b) => a.cy - b.cy);
  for (let i = 1; i < labels.length; i++)                 // 라벨 세로 충돌 회피
    if (labels[i].ly - labels[i - 1].ly < 18) labels[i].ly = labels[i - 1].ly + 18;
  const gLab = svg.append("g");
  labels.forEach(d => {
    gLab.append("line")
      .attr("x1", xBarR + 2).attr("y1", d.cy).attr("x2", xLab - 5).attr("y2", d.ly)
      .attr("stroke", COLOR[d.key]).attr("stroke-width", 1).attr("opacity", 0.5);
    const t = gLab.append("text")
      .attr("x", xLab).attr("y", d.ly + 4).attr("text-anchor", "start");
    t.append("tspan").attr("fill", COLOR[d.key]).attr("font-weight", 700).attr("font-size", 13)
      .text(d.key);
    t.append("tspan").attr("fill", "#9aa0aa").attr("font-weight", 500).attr("font-size", 12)
      .text(` ${fmt(d.pop)}`);
  });

  // ── 손주석 레이어 (대륙별 키 그룹, 스텝에서 토글) ─
  const gA = svg.append("g");
  const mkAnno = id => gA.append("g").attr("data-id", id).style("transition", "opacity .5s ease");
  function anno(key, yr, tx, ty, l1, l2) {
    const g = mkAnno(key);
    const s = seg(key, yr), c = COLOR[key];
    g.append("line")
      .attr("x1", tx).attr("y1", ty + 24).attr("x2", s.cx).attr("y2", s.cy)
      .attr("stroke", c).attr("stroke-width", 1.2).attr("stroke-dasharray", "3 3")
      .attr("opacity", 0.6);
    g.append("circle").attr("cx", s.cx).attr("cy", s.cy).attr("r", 3.2).attr("fill", c);
    const t = g.append("text").attr("x", tx).attr("y", ty)
      .attr("paint-order", "stroke").attr("stroke", "#faf8f3").attr("stroke-width", 3.6)
      .attr("stroke-linejoin", "round");
    t.append("tspan").attr("x", tx).attr("fill", c).attr("font-weight", 800).attr("font-size", 15)
      .text(l1);
    t.append("tspan").attr("x", tx).attr("dy", "1.35em").attr("fill", "#6b7280")
      .attr("font-weight", 600).attr("font-size", 12.5).text(l2);
  }
  // 유럽: 반세기째 제자리 (반증 사례)
  anno("유럽", 1982, 236, 150, "유럽은 제자리", "50년간 1.4배");
  // 아프리카: 가장 가파른 증가
  anno("아프리카", 1997, 540, 100, "아프리카, 거의 4배", "가장 빠른 증가율");

  // 아시아: 오렌지 덩어리 안에 흰 글씨로 핵심 발견 (지시선 없이)
  const gAsia = mkAnno("아시아");
  const ax = seg("아시아", 1972).cx;
  const ga = gAsia.append("text").attr("text-anchor", "middle")
    .attr("paint-order", "stroke").attr("stroke", "rgba(16,18,24,0.28)")
    .attr("stroke-width", 4).attr("stroke-linejoin", "round");
  ga.append("tspan").attr("x", ax).attr("y", 466).attr("fill", "#fff")
    .attr("font-weight", 800).attr("font-size", 19).text("아시아만 +24억 명");
  ga.append("tspan").attr("x", ax).attr("y", 490).attr("fill", "#fff")
    .attr("font-weight", 600).attr("font-size", 13.5).text("세계 인구 증가분의 2/3");

  // ── 스크롤 스텝 제어 ─────────────────────────
  function focus(keys) {                          // 대륙별: 해당 층만 진하게, 나머지 페이드
    const all = !keys || keys === "all";
    layer.style("opacity", d => all || keys.includes(d.key) ? 1 : 0.1);
  }
  function annotations(ids) {                      // data-id 키로 손주석 표시/숨김
    gA.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(d3.select(this).attr("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations(["아시아", "아프리카", "유럽"]);   // 기본 상태(전체)

  // ── 썸네일: 색 면만 남기고 모두 제거 ─────────
  if (opts.thumb) {
    [gGrid, gY, gX, gTot, gLab, gA].forEach(g => g.remove());
    svg.selectAll("text").remove();
  }
  return { node: svg.node(), focus, annotations };
}
