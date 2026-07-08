// ============================================================
// 세계 항공 노선 지도 (D3 geo, 대권항로 arc flow map)
// OpenFlights 상위 노선. 곡선=지구본 위 최단경로(great circle),
// 굵기·진하기=편수. 북미·유럽·동아시아 세 허브가 성운처럼 빛난다.
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import * as topojson from "https://esm.sh/topojson-client@3";
import { tooltip } from "../js/tooltip.js";

export function renderFlightMap(el, data, world, opts = {}) {
  const W = 1000, H = 560;
  const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
  const path = d3.geoPath(proj); // LineString을 대권항로로 리샘플링해 곡선으로 그린다
  const land = topojson.feature(world, world.objects.countries);
  const HOT = "#e03131";
  const tip = opts.thumb ? null : tooltip();

  // 상위 300개 노선만 사용(명료성). 대권거리로 단거리/장거리(대양 횡단) 분리.
  const toRad = Math.PI / 180, ER = 6371;
  const gc = d => {
    const dlon = (d.e_lon - d.s_lon) * toRad, dlat = (d.e_lat - d.s_lat) * toRad;
    const a = Math.sin(dlat / 2) ** 2 +
      Math.cos(d.s_lat * toRad) * Math.cos(d.e_lat * toRad) * Math.sin(dlon / 2) ** 2;
    return 2 * ER * Math.asin(Math.sqrt(a));
  };
  const routes = data.routes.slice(0, 300);
  const wScale = d3.scaleSqrt().domain([6, 20]).range([0.4, 2.1]);
  const oShort = d3.scaleLinear().domain([6, 20]).range([0.08, 0.20]).clamp(true);
  const oLong = d3.scaleLinear().domain([6, 20]).range([0.25, 0.55]).clamp(true);
  const short = [], long = [];
  routes.forEach(d => (gc(d) > 4000 ? long : short).push(d));
  short.sort((a, b) => a.cnt - b.cnt); // 붐비는 노선을 위에 그린다
  long.sort((a, b) => a.cnt - b.cnt);
  const arc = d => path({ type: "LineString", coordinates: [[d.s_lon, d.s_lat], [d.e_lon, d.e_lat]] });

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", "세계 항공 노선 지도");

  // ── 배경: 바다 + 그라티큘 + 육지 ───────────────────
  svg.append("path").datum({ type: "Sphere" }).attr("d", path)
    .attr("fill", "#eef2f6").attr("stroke", "#dfe4ea");
  if (!opts.thumb)
    svg.append("path").datum(d3.geoGraticule10()).attr("d", path)
      .attr("fill", "none").attr("stroke", "#e6eaef").attr("stroke-width", 0.5);
  svg.append("path").datum(land).attr("d", path)
    .attr("fill", "#dde2e8").attr("stroke", "#fff").attr("stroke-width", 0.4);

  // ── 1) 대륙 안을 오가는 단거리 노선 — 옅은 붉은 안개 ──
  //    (겹칠수록 짙어져 허브가 스스로 밝아진다)
  const shortSel = svg.append("g").attr("fill", "none").attr("stroke", HOT).attr("stroke-linecap", "round")
    .selectAll("path").data(short).join("path")
    .attr("d", arc).attr("stroke-width", d => wScale(d.cnt)).attr("stroke-opacity", d => oShort(d.cnt));

  // ── 2) 대양을 건너는 장거리 노선 — 더 밝은 붉은 선(연결의 뼈대) ──
  const longSel = svg.append("g").attr("fill", "none").attr("stroke", HOT).attr("stroke-linecap", "round")
    .selectAll("path").data(long).join("path")
    .attr("d", arc).attr("stroke-width", d => wScale(d.cnt)).attr("stroke-opacity", d => oLong(d.cnt));

  // ── hover: 얇은 노선을 가리키면 굵고 진하게 강조 + 편수 툴팁 ──
  //    arc는 얇아 히트가 어려우니 pointer-events를 스트로크로 열고, hover 시 굵게.
  const attachHover = (sel, oScale) => sel
    .attr("pointer-events", "stroke").style("cursor", "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      d3.select(this).raise()
        .attr("stroke-width", wScale(d.cnt) + 1.6).attr("stroke-opacity", 0.95);
      tip.show(`이 노선 운항 <b>${d.cnt}</b>편`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, d) {
      if (!tip) return;
      d3.select(this)
        .attr("stroke-width", wScale(d.cnt)).attr("stroke-opacity", oScale(d.cnt));
      tip.hide();
    });
  attachHover(shortSel, oShort);
  attachHover(longSel, oLong);

  // ── 허브: 노선 편수 합이 큰 공항(앵커 점) ──────────
  const hub = new Map();
  routes.forEach(d => {
    const add = (lon, lat) => {
      const k = lon.toFixed(2) + "," + lat.toFixed(2);
      const h = hub.get(k) || { lon, lat, v: 0 }; h.v += d.cnt; hub.set(k, h);
    };
    add(d.s_lon, d.s_lat); add(d.e_lon, d.e_lat);
  });
  const hubs = [...hub.values()].sort((a, b) => b.v - a.v).slice(0, 16);
  const rHub = d3.scaleSqrt().domain([0, d3.max(hubs, h => h.v)]).range([0, 4.2]);
  svg.append("g").selectAll("circle").data(hubs).join("circle")
    .attr("transform", h => { const p = proj([h.lon, h.lat]); return p ? `translate(${p})` : "translate(-9,-9)"; })
    .attr("r", h => rHub(h.v)).attr("fill", "#c92a2a").attr("fill-opacity", 0.85)
    .attr("stroke", "#fff").attr("stroke-width", 0.5);

  if (!opts.thumb) {
    // ── 직접 라벨: 세 개의 빛나는 허브 지역(범례 대체) ──
    const region = [
      { t: "북미", lon: -97, lat: 48 },
      { t: "유럽", lon: 10, lat: 53 },
      { t: "동아시아", lon: 123, lat: 38 },
    ];
    svg.append("g").attr("font-family", "Pretendard, sans-serif")
      .attr("font-weight", 800).attr("font-size", 15).attr("text-anchor", "middle")
      .selectAll("text").data(region).join("text")
      .attr("transform", d => `translate(${proj([d.lon, d.lat])})`)
      .attr("fill", "#16181d").attr("stroke", "#faf8f3").attr("stroke-width", 3.4)
      .attr("stroke-linejoin", "round").attr("paint-order", "stroke").text(d => d.t);

    // ── 손 주석: 대양 횡단 항로 콜아웃(북대서양) ────────
    const tp = proj([-38, 47]);   // 북대서양 항로 위의 한 점
    const ax = proj([-40, 16]);   // 주석 텍스트 앵커(빈 대서양)
    const ann = svg.append("g").attr("font-family", "Pretendard, sans-serif");
    ann.append("path")            // 곡선 리더
      .attr("d", `M${ax[0]},${ax[1] - 14} Q${ax[0] - 16},${(ax[1] - 14 + tp[1]) / 2} ${tp[0]},${tp[1] + 4}`)
      .attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 1)
      .attr("stroke-dasharray", "2 3").attr("stroke-opacity", 0.9);
    ann.append("circle").attr("cx", tp[0]).attr("cy", tp[1]).attr("r", 3)
      .attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 1.4);
    const tx = ann.append("text").attr("text-anchor", "middle")
      .attr("stroke", "#faf8f3").attr("stroke-width", 3.2)
      .attr("stroke-linejoin", "round").attr("paint-order", "stroke");
    tx.append("tspan").attr("x", ax[0]).attr("y", ax[1])
      .attr("font-size", 12).attr("font-weight", 700).attr("fill", HOT).text("북대서양 항로");
    tx.append("tspan").attr("x", ax[0]).attr("dy", 19)
      .attr("font-size", 15).attr("font-weight", 800).attr("fill", "#16181d").text("대양을 건너는 굵은 선은");
    tx.append("tspan").attr("x", ax[0]).attr("dy", 19)
      .attr("font-size", 15).attr("font-weight", 800).attr("fill", "#16181d").text("손에 꼽힌다");
  }

  if (opts.thumb) svg.selectAll("text").remove();
  return svg.node();
}
