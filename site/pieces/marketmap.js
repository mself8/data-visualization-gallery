// ============================================================
// E1 — 시가총액 마켓맵 (D3 treemap)
// 집중도 서사 + 등락률 색(한국식) + 거인 강조 + 손주석
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

export function renderMarketmap(el, data, opts = {}) {
  const W = 1000, H = 620;
  const color = d3.scaleLinear().domain([-6, 0, 6])
    .range(["#1c6dd0", "#eef0f2", "#e03131"]).clamp(true);

  const root = d3.hierarchy({ children: data.companies }).sum(d => d.jo)
    .sort((a, b) => b.value - a.value);
  d3.treemap().size([W, H]).paddingInner(2).round(true)(root);
  const leaves = root.leaves();
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg")
    .attr("class", "chart").attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img").attr("aria-label", "시가총액 마켓맵");

  const cell = svg.selectAll("g.cell").data(leaves).join("g")
    .attr("transform", d => `translate(${d.x0},${d.y0})`);

  cell.append("rect")
    .attr("width", d => d.x1 - d.x0).attr("height", d => d.y1 - d.y0)
    .attr("rx", 3).attr("fill", d => color(d.data.ret))
    .attr("stroke", "#fff").attr("stroke-width", 1);

  // 라벨(칸이 충분히 클 때만)
  cell.each(function (d) {
    const w = d.x1 - d.x0, h = d.y1 - d.y0;
    if (w < 44 || h < 24) return;
    const dark = Math.abs(d.data.ret) >= 3.5;
    const ink = dark ? "#fff" : "#1a1a1a";
    const fs = Math.max(10, Math.min(22, Math.sqrt(w * h) / 11));
    const g = d3.select(this);
    g.append("text").attr("x", 7).attr("y", fs + 4)
      .attr("fill", ink).attr("font-weight", 700).attr("font-size", fs)
      .text(d.data.name);
    if (h > 40)
      g.append("text").attr("x", 7).attr("y", fs * 2 + 6)
        .attr("fill", ink).attr("font-size", Math.max(9, fs * 0.62))
        .attr("opacity", 0.85).attr("font-family", "ui-monospace,monospace")
        .text(`${d.data.jo}조`);
  });

  // 거인(삼성·SK) 강조 테두리
  cell.filter((d, i) => i < 2).select("rect")
    .attr("stroke", "#16181d").attr("stroke-width", 2.4);

  // hover: 셀 테두리 굵게 + 툴팁 (셀 그룹에 부착 → 라벨 위에서도 깜빡임 없음)
  cell.style("cursor", opts.thumb ? "default" : "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      const r = d3.select(this).select("rect");
      this._s = r.attr("stroke"); this._sw = r.attr("stroke-width");
      r.attr("stroke", "#16181d").attr("stroke-width", 3);
      tip.show(`<b>${d.data.name}</b>\n시총 ${d.data.jo}조 · 등락 ${d.data.ret}%`);
    })
    .on("mousemove", ev => { if (tip) tip.move(ev); })
    .on("mouseleave", function () {
      if (!tip) return;
      d3.select(this).select("rect").attr("stroke", this._s).attr("stroke-width", this._sw);
      tip.hide();
    });

  // 집중도 주석 (배경 박스 + 리더선)
  const g0 = leaves[0];                       // 삼성전자 셀
  const ax = 606, ay = 22, aw = 372, ah = 60;
  const anno = svg.append("g");
  anno.append("path")
    .attr("d", `M${ax},${ay + ah / 2} L${(g0.x0 + g0.x1) / 2},${(g0.y0 + g0.y1) / 2}`)
    .attr("stroke", "#16181d").attr("stroke-width", 1).attr("stroke-dasharray", "3,3")
    .attr("opacity", 0.5);
  anno.append("rect").attr("x", ax).attr("y", ay).attr("width", aw).attr("height", ah)
    .attr("rx", 8).attr("fill", "#fffefb").attr("stroke", "#16181d").attr("stroke-width", 1.4);
  anno.append("text").attr("x", ax + 16).attr("y", ay + 26)
    .attr("font-weight", 800).attr("font-size", 16).attr("fill", "#16181d")
    .text("삼성전자 · SK하이닉스, 단 두 곳이");
  anno.append("text").attr("x", ax + 16).attr("y", ay + 47)
    .attr("font-size", 14).attr("fill", "#3d424b")
    .html(`상위 45개 시총의 <tspan font-weight="800" fill="#c92a2a" font-size="17">${data.top2_share}%</tspan>를 차지한다`);

  if (opts.thumb) {   // 썸네일: 라벨·주석 제거, 색 블록만
    anno.remove();
    svg.selectAll("text").remove();
    cell.selectAll("rect").attr("stroke", "#fff").attr("stroke-width", 1);
  }
  return svg.node();
}
