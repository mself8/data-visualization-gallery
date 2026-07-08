// ============================================================
// 히어로 N2 — 대장주 성장률 순위 레이스 (Bump chart, D3)
// 모티프: NYT식 랭킹 Bump. 손주석 + 시각 위계 + 스크롤 포커스.
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const HERO = {                       // 주인공 시그니처 색
  "SK하이닉스": "#1c6dd0",
  "삼성전기":   "#e8590c",
  "삼성전자":   "#2f9e44",
  "NAVER":     "#d6336c",           // 하락 강조
};
const MUTE = "#c2c6cd";

export function initRankRace(el, data, opts = {}) {
  const { years, series } = data;
  const n = series.length;
  const W = 1000, H = 620;
  const m = { t: 48, r: 214, b: 46, l: 132 };

  const x = d3.scalePoint().domain(years).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([1, n]).range([m.t, H - m.b]);
  const line = d3.line().x(d => x(d.date)).y(d => y(d.rank)).curve(d3.curveBumpX);
  const color = name => HERO[name] || MUTE;
  const isHero = name => name in HERO;
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg")
    .attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "대장주 성장률 순위 레이스 범프 차트");

  // ── 축: 연도(하단) ───────────────────────────
  const gx = svg.append("g").attr("class", "axis-year")
    .attr("transform", `translate(0,${H - m.b + 6})`);
  gx.selectAll("text").data(years).join("text")
    .attr("x", d => x(d)).attr("text-anchor", "middle")
    .text(d => `'${String(d).slice(2)}`);

  // ── 좌측 순위 눈금 (1위=위) ──────────────────
  const gr = svg.append("g").attr("class", "rank-tick");
  gr.selectAll("text").data(d3.range(1, n + 1)).join("text")
    .attr("x", m.l - 40).attr("y", d => y(d) + 4).attr("text-anchor", "end")
    .text(d => `${d}위`);

  // ── 시리즈 (라인 + 노드 + 라벨) ──────────────
  const gS = svg.append("g");
  const groups = gS.selectAll("g.series").data(series, d => d.name).join("g")
    .attr("class", "series").attr("data-name", d => d.name);

  groups.append("path")
    .attr("class", "series-line")
    .attr("d", d => line(d.values))
    .attr("stroke", d => color(d.name))
    .attr("stroke-width", d => isHero(d.name) ? 3.6 : 2)
    .attr("opacity", d => isHero(d.name) ? 1 : 0.55);

  groups.each(function (s) {
    const R = isHero(s.name) ? 4.5 : 3;
    d3.select(this).selectAll("circle").data(s.values).join("circle")
      .attr("class", "series-node")
      .attr("cx", d => x(d.date)).attr("cy", d => y(d.rank))
      .attr("r", R)
      .attr("fill", color(s.name))
      .attr("opacity", isHero(s.name) ? 1 : 0.55)
      .style("cursor", "pointer")
      .on("mouseenter", function (ev, d) {
        if (!tip) return;
        d3.select(this).attr("r", R + 2.4).attr("stroke", "#fff").attr("stroke-width", 1.5);
        tip.show(`<b>${s.name}</b>\n${d.date}: ${d.mult}배 · ${d.rank}위`);
      })
      .on("mousemove", ev => tip && tip.move(ev))
      .on("mouseleave", function () {
        if (!tip) return;
        d3.select(this).attr("r", R).attr("stroke", null).attr("stroke-width", null);
        tip.hide();
      });
  });

  // 오른쪽 끝 직접 라벨 (범례 대신)
  groups.append("text")
    .attr("class", "series-label")
    .attr("x", d => x(d.values.at(-1).date) + 12)
    .attr("y", d => y(d.values.at(-1).rank) + 4)
    .attr("fill", d => isHero(d.name) ? color(d.name) : "#8b9098")
    .html(d => `${d.name} <tspan class="mult" fill="#9aa0aa">${d.final_mult}배</tspan>`);

  // ── 주석 레이어 ──────────────────────────────
  const gA = svg.append("g");
  const pt = (name, year) => {
    const s = series.find(v => v.name === name);
    const v = s.values.find(p => p.date === year) || s.values.at(-1);
    return [x(v.date), y(v.rank)];
  };
  function anno(id, name, year, dx, dy, text, align = "start") {
    const [px, py] = pt(name, year);
    const g = gA.append("g").attr("class", "anno").attr("data-id", id).attr("opacity", 0);
    g.append("path").attr("class", "anno-lead")
      .attr("d", `M${px},${py} L${px + dx},${py + dy}`);
    g.append("circle").attr("cx", px).attr("cy", py).attr("r", 3.5)
      .attr("fill", "none").attr("stroke", color(name)).attr("stroke-width", 2);
    const t = g.append("text").attr("class", "anno-text")
      .attr("x", px + dx + (align === "end" ? -6 : 6))
      .attr("y", py + dy).attr("text-anchor", align).attr("fill", "#22262d");
    text.split("\n").forEach((ln, i) =>
      t.append("tspan").attr("x", px + dx + (align === "end" ? -6 : 6))
        .attr("dy", i ? "1.25em" : 0).text(ln)
        .attr("fill", i ? "#6b7280" : "#22262d")
        .attr("font-weight", i ? 400 : 600));
    return g;
  }
  anno("sk-start", "SK하이닉스", years[0], -8, -34, "SK하이닉스\n출발은 중위권", "end");
  anno("sk-end", "SK하이닉스", years.at(-1), -70, -30,
       "AI·HBM 슈퍼사이클\n→ 1위 등극", "end");
  anno("samsung", "삼성전자", 2020, 6, 40, "삼성전자\n줄곧 선두권, 지금은 3위");
  anno("sem", "삼성전기", 2023, -6, 38, "삼성전기\n조용한 30배 상승", "end");

  // ── 포커스/주석 제어 (스크롤 스텝용) ─────────
  function focus(names) {
    const all = names === "all" || !names;
    groups.each(function (s) {
      const on = all ? true : names.includes(s.name);
      const g = d3.select(this);
      g.select(".series-line")
        .attr("opacity", on ? (isHero(s.name) || !all ? 1 : 0.5) : 0.14)
        .attr("stroke", on ? color(s.name) : MUTE)
        .attr("stroke-width", on && !all ? 4.4 : (isHero(s.name) ? 3.6 : 2));
      g.selectAll(".series-node").attr("opacity", on ? (all ? (isHero(s.name) ? 1 : 0.5) : 1) : 0.1);
      g.select(".series-label").attr("opacity", on ? 1 : 0.12);
    });
  }
  function annotations(ids) {
    gA.selectAll(".anno").attr("opacity", function () {
      return ids && ids.includes(d3.select(this).attr("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations([]);
  if (opts.thumb) {   // 썸네일: 축·라벨·주석 제거, 곡선만
    gx.remove(); gr.remove(); gA.remove();
    groups.selectAll(".series-label").remove();
  }
  return { focus, annotations, svg };
}
