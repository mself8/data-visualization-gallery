// ============================================================
// N6 — 세계 지진 헥스빈 지도 (D3 geo + d3-hexbin, 공간 집계)
// 최근 30일 규모 2.5+ 지진을 육각 격자에 모아 '밀도'로 칠한다.
// 낱낱의 점 대신 '어디에 몰리는가'가 드러난다 — 불의 고리.
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { hexbin as d3hexbin } from "https://esm.sh/d3-hexbin@0.2";
import * as topojson from "https://esm.sh/topojson-client@3";
import { tooltip } from "../js/tooltip.js";

export function renderHexQuake(el, data, world, opts = {}) {
  const W = 1000, H = 560;
  const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
  const path = d3.geoPath(proj);
  const land = topojson.feature(world, world.objects.countries);
  const tip = opts.thumb ? null : tooltip();

  // 지진을 화면 좌표로 투영(투영 실패/무한대 제거)
  const pts = [];
  for (const d of data.quakes) {
    const p = proj([d.lon, d.lat]);
    if (p && isFinite(p[0]) && isFinite(p[1])) pts.push(p);
  }

  // ── 육각 격자 집계: 한 칸에 겹친 지진 개수 = 밀도 ──
  const hb = d3hexbin().radius(9).extent([[0, 0], [W, H]]);
  const bins = hb(pts);
  const maxLen = d3.max(bins, b => b.length) || 1;

  // 밀도 색: 옅은 노랑(드묾) → 짙은 빨강(밀집). sqrt로 저밀도 칸까지 살린다.
  const tScale = d3.scaleSqrt().domain([1, Math.max(2, maxLen)]).range([0, 1]).clamp(true);
  const ramp = n => d3.interpolateYlOrRd(0.12 + 0.88 * tScale(n));

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "세계 지진 헥스빈 밀도 지도");

  // ── 배경: 바다 + 그라티큘 + 육지 (형제 지도와 통일) ──
  svg.append("path").datum({ type: "Sphere" }).attr("d", path)
    .attr("fill", "#eef2f6").attr("stroke", "#dfe4ea");
  if (!opts.thumb)
    svg.append("path").datum(d3.geoGraticule10()).attr("d", path)
      .attr("fill", "none").attr("stroke", "#e6eaef").attr("stroke-width", 0.5);
  svg.append("path").datum(land).attr("d", path)
    .attr("fill", "#dde2e8").attr("stroke", "#fff").attr("stroke-width", 0.4);

  // ── 육각 밀도면: 밀집한 칸을 위(더 뜨겁게)에 그린다 ──
  const hexPath = hb.hexagon();
  const hex = svg.append("g").attr("stroke", "#fff").attr("stroke-width", 0.35).attr("stroke-opacity", 0.55)
    .selectAll("path").data(bins.slice().sort((a, b) => a.length - b.length)).join("path")
    .attr("transform", b => `translate(${b.x.toFixed(2)},${b.y.toFixed(2)})`)
    .attr("d", hexPath)
    .attr("fill", b => ramp(b.length))
    .attr("fill-opacity", 0.92);

  // ── hover: 이 칸에 겹친 지진 수 (칸 테두리 강조) ──
  hex.style("cursor", "pointer")
    .on("mouseenter", function (ev, b) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke", "#16181d").attr("stroke-width", 1.6).attr("stroke-opacity", 1);
      tip.show(`이 칸 지진 <b>${b.length}</b>건`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function () {
      if (!tip) return;
      d3.select(this).attr("stroke", null).attr("stroke-width", null).attr("stroke-opacity", null);
      tip.hide();
    });

  if (!opts.thumb) {
    // ── 손 주석: '불의 고리' — 태평양 위에 떠서 테두리(안데스)를 가리킨다 ──
    const tp = proj([-71, -30]);    // 안데스(칠레·아르헨티나) — 링의 동쪽 벽
    const ax = proj([-104, -22]);   // 텍스트 앵커: 텅 빈 남동태평양
    const ann = svg.append("g").attr("font-family", "Pretendard, sans-serif");
    const lx = ax[0] + 8, ly = ax[1] + 4;
    ann.append("path")             // 아래로 완만히 휜 점선 리더
      .attr("d", `M${lx},${ly} Q${(lx + tp[0]) / 2},${Math.max(ly, tp[1]) + 26} ${tp[0] - 5},${tp[1] - 3}`)
      .attr("fill", "none").attr("stroke", "#c92a2a").attr("stroke-width", 1.1)
      .attr("stroke-dasharray", "2 3").attr("stroke-opacity", 0.9);
    ann.append("circle").attr("cx", tp[0]).attr("cy", tp[1]).attr("r", 4)
      .attr("fill", "none").attr("stroke", "#c92a2a").attr("stroke-width", 1.5);
    const tx = ann.append("text").attr("text-anchor", "end")
      .attr("stroke", "#faf8f3").attr("stroke-width", 3.4)
      .attr("stroke-linejoin", "round").attr("paint-order", "stroke");
    tx.append("tspan").attr("x", ax[0]).attr("y", ax[1] - 20)
      .attr("font-size", 13).attr("font-weight", 800).attr("fill", "#c92a2a").text("불의 고리");
    tx.append("tspan").attr("x", ax[0]).attr("dy", 21)
      .attr("font-size", 16).attr("font-weight", 800).attr("fill", "#16181d").text("태평양을 두른 테두리를 따라");
    tx.append("tspan").attr("x", ax[0]).attr("dy", 21)
      .attr("font-size", 16).attr("font-weight", 800).attr("fill", "#16181d").text("지진이 촘촘히 늘어선다");

    // ── 밀도 범례: 육각 한 칸에 겹친 지진 수 (범례 대신 직접 견본) ──
    let legVals = [1, Math.round(maxLen * 0.34), Math.round(maxLen * 0.67), maxLen];
    legVals = [...new Set(legVals.filter(v => v >= 1))].sort((a, b) => a - b);
    const lg = svg.append("g").attr("transform", `translate(30,${H - 84})`)
      .attr("font-family", "Pretendard, sans-serif");
    lg.append("rect").attr("x", -12).attr("y", -26).attr("rx", 8)
      .attr("width", Math.max(150, legVals.length * 30 + 24)).attr("height", 66)
      .attr("fill", "#faf8f3").attr("fill-opacity", 0.82).attr("stroke", "#e6e2d8");
    lg.append("text").attr("x", 0).attr("y", -12).attr("font-size", 12).attr("font-weight", 700)
      .attr("fill", "#3d424b").text("육각 한 칸의 지진 수");
    const sw = lg.append("g").attr("transform", "translate(6,14)");
    legVals.forEach((v, i) => {
      const cx = i * 30;
      sw.append("path").attr("transform", `translate(${cx},0)`).attr("d", hexPath)
        .attr("fill", ramp(v)).attr("stroke", "#fff").attr("stroke-width", 0.5);
      sw.append("text").attr("x", cx).attr("y", 22).attr("text-anchor", "middle")
        .attr("font-size", 11).attr("fill", "#6b7280").text(v);
    });
  }

  if (opts.thumb) svg.selectAll("text").remove();
  return svg.node();
}
