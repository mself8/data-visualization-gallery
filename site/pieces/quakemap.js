// ============================================================
// N5 — 세계 지진 지도 (D3 geo, 점 지도)
// 최근 30일 규모 2.5+ 지진. 크기·색 = 규모. 판 경계가 드러난다.
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import * as topojson from "https://esm.sh/topojson-client@3";
import { tooltip } from "../js/tooltip.js";

export function renderQuakeMap(el, data, world, opts = {}) {
  const W = 1000, H = 560;
  const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
  const path = d3.geoPath(proj);
  const land = topojson.feature(world, world.objects.countries);

  const rMag = d3.scaleSqrt().domain([2.5, 8]).range([1.3, 15]);
  const cMag = d3.scaleSequential(d3.interpolateYlOrRd).domain([2.5, 6.5]);
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", "세계 지진 지도");

  svg.append("path").datum({ type: "Sphere" }).attr("d", path)
    .attr("fill", "#eef2f6").attr("stroke", "#dfe4ea");
  if (!opts.thumb)
    svg.append("path").datum(d3.geoGraticule10()).attr("d", path)
      .attr("fill", "none").attr("stroke", "#e2e6ec").attr("stroke-width", 0.5);
  svg.append("path").datum(land).attr("d", path)
    .attr("fill", "#d5dae1").attr("stroke", "#fff").attr("stroke-width", 0.4);

  const q = data.quakes.slice().sort((a, b) => a.mag - b.mag);
  svg.append("g").selectAll("circle").data(q).join("circle")
    .attr("transform", d => { const p = proj([d.lon, d.lat]); return p ? `translate(${p})` : "translate(-99,-99)"; })
    .attr("r", d => rMag(d.mag)).attr("fill", d => cMag(d.mag))
    .attr("fill-opacity", 0.72).attr("stroke", d => d3.color(cMag(d.mag)).darker(0.6))
    .attr("stroke-width", 0.5).style("cursor", "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      d3.select(this).raise().attr("r", rMag(d.mag) + 3).attr("fill-opacity", 1).attr("stroke-width", 1.2);
      tip.show(`<b>규모 ${d.mag}</b>\n${d.place}\n깊이 ${d.depth}km`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, d) {
      if (!tip) return;
      d3.select(this).attr("r", rMag(d.mag)).attr("fill-opacity", 0.72).attr("stroke-width", 0.5);
      tip.hide();
    });

  if (!opts.thumb) {   // 규모 범례
    const lg = svg.append("g").attr("transform", `translate(${W - 150},${H - 108})`);
    lg.append("text").attr("y", -8).attr("font-size", 12).attr("font-weight", 700).attr("fill", "#3d424b").text("규모(M)");
    [4, 5, 6, 7].forEach((m, i) => {
      const cy = i * 24 + 8;
      lg.append("circle").attr("cx", 12).attr("cy", cy).attr("r", rMag(m)).attr("fill", cMag(m)).attr("fill-opacity", 0.72);
      lg.append("text").attr("x", 34).attr("y", cy + 4).attr("font-size", 11).attr("fill", "#6b7280").text(`M ${m}`);
    });
  }
  return svg.node();
}
