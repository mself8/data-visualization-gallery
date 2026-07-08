// ============================================================
// N7 — 세계 소득 지도 (D3 choropleth) — hover + 스크롤리텔링
// 국가 색 = 1인당 GDP(로그). 데이터 없으면 회색.
// 레퍼런스: Moody's – Office Vacancies Data Story (IIB Awards 2024 Gold)
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import * as topojson from "https://esm.sh/topojson-client@3";
import { tooltip } from "../js/tooltip.js";

// 스텝별 강조 국가군 (ISO 숫자 코드, countries-110m.json 기준)
const WEALTHY = [ // 북미·서유럽·동아시아
  "124", "840",                                                                 // 북미
  "372", "826", "250", "276", "528", "056", "442", "756", "040", "208",
  "578", "752", "246", "352", "380", "724", "620", "300",                        // 서유럽
  "392", "410", "158",                                                           // 동아시아
];
const AFRICA = [ // 사하라 이남 아프리카
  "024", "072", "108", "120", "140", "148", "178", "180", "204", "226", "231",
  "232", "262", "266", "270", "288", "324", "384", "404", "426", "430", "450",
  "454", "466", "478", "508", "516", "562", "566", "624", "646", "686", "694",
  "706", "710", "716", "728", "729", "748", "768", "800", "834", "854", "894",
];
const TOP = ["578", "414", "840", "372", "756", "528"];      // 최상위 6
const BOTTOM = ["180", "430", "108", "716", "624", "562"];   // 최하위 6
const CONTRAST = [...TOP, ...BOTTOM];
export const GROUPS = { wealthy: WEALTHY, africa: AFRICA, contrast: CONTRAST };

const tipHtml = (name, v) => v != null
  ? `<b>${name}</b>\n1인당 GDP $${v.toLocaleString()}`
  : `<b>${name}</b>\n데이터 없음`;

export function renderChoropleth(el, data, world, opts = {}) {
  const W = 1000, H = 540;
  const proj = d3.geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: "Sphere" });
  const path = d3.geoPath(proj);
  const feats = topojson.feature(world, world.objects.countries).features;
  const color = d3.scaleSequentialLog(d3.interpolateYlGnBu).domain([300, 60000]).clamp(true);
  const NODATA = "#e9ecf0";
  const tip = opts.thumb ? null : tooltip();

  let focusIds = null; // null → 전체
  const fillOpFor = f => (!focusIds || focusIds.has(String(f.id))) ? 1 : 0.12;

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", "세계 소득 지도");

  svg.append("path").datum({ type: "Sphere" }).attr("d", path).attr("fill", "#f4f6f8");

  const countries = svg.append("g").selectAll("path").data(feats).join("path")
    .attr("d", path)
    .attr("fill", f => { const v = data.byId[f.id]; return v != null ? color(v) : NODATA; })
    .attr("stroke", "#fff").attr("stroke-width", 0.4)
    .style("transition", "fill-opacity .5s ease").style("cursor", "pointer")
    .on("mouseenter", function (ev, f) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke", "#1f2937").attr("stroke-width", 1.4).style("fill-opacity", 1);
      tip.show(tipHtml(f.properties.name, data.byId[f.id]));
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, f) {
      if (!tip) return;
      d3.select(this).attr("stroke", "#fff").attr("stroke-width", 0.4).style("fill-opacity", fillOpFor(f));
      tip.hide();
    });

  if (!opts.thumb) {   // 로그 그라데이션 범례
    const lw = 220, lh = 10, lx = W - lw - 24, ly = H - 40;
    const defs = svg.append("defs");
    const grad = defs.append("linearGradient").attr("id", "clr").attr("x1", "0").attr("x2", "1");
    d3.range(0, 1.01, 0.1).forEach(t => grad.append("stop").attr("offset", `${t * 100}%`).attr("stop-color", d3.interpolateYlGnBu(t)));
    const lg = svg.append("g").attr("transform", `translate(${lx},${ly})`);
    lg.append("text").attr("y", -8).attr("font-size", 12).attr("font-weight", 700).attr("fill", "#3d424b").text("1인당 GDP (US$)");
    lg.append("rect").attr("width", lw).attr("height", lh).attr("rx", 2).attr("fill", "url(#clr)");
    const sc = d3.scaleLog().domain([300, 60000]).range([0, lw]);
    [500, 2000, 10000, 50000].forEach(v => {
      const x = sc(v);
      lg.append("text").attr("x", x).attr("y", 26).attr("text-anchor", "middle").attr("font-size", 10).attr("fill", "#6b7280")
        .text(v >= 1000 ? `${v / 1000}천` : v);
    });
  }

  // ── 주석 (키별 그룹) ─────────────────────────
  const anno = svg.append("g").attr("class", "anno");
  if (!opts.thumb) {
    const byIdFeat = new Map(feats.map(f => [String(f.id), f]));
    const P = (lon, lat) => proj([lon, lat]);
    const cen = id => path.centroid(byIdFeat.get(id));
    const mk = id => anno.append("g").attr("data-id", id).style("transition", "opacity .5s ease");

    // 부유 지역 — 세 개의 지역 태그
    const wealthy = mk("wealthy");
    const tag = (lon, lat, txt) => {
      const p = P(lon, lat);
      wealthy.append("text").attr("x", p[0]).attr("y", p[1]).attr("text-anchor", "middle")
        .attr("font-size", 15).attr("font-weight", 800).attr("fill", "#0b3d5c")
        .attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke").text(txt);
    };
    tag(-98, 63, "북미"); tag(6, 64, "서유럽"); tag(140, 46, "동아시아");

    // 사하라 이남 아프리카
    const africa = mk("africa");
    const ap = P(22, -14);
    const al = africa.append("text").attr("x", ap[0]).attr("y", ap[1]).attr("text-anchor", "middle")
      .attr("fill", "#9c4221").attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke");
    al.append("tspan").attr("x", ap[0]).attr("font-size", 15).attr("font-weight", 800).text("사하라 이남 아프리카");
    al.append("tspan").attr("x", ap[0]).attr("dy", 19).attr("font-size", 12.5).attr("font-weight", 600)
      .attr("fill", "#b5651d").text("대체로 옅은 색 — 낮은 1인당 소득");

    // 대비 — 최상위 / 최하위
    const contrast = mk("contrast");
    const marker = (id, lon, lat, txt, fill) => {
      const c = cen(id), a = P(lon, lat);
      contrast.append("line").attr("x1", c[0]).attr("y1", c[1]).attr("x2", a[0]).attr("y2", a[1])
        .attr("stroke", "#9aa0aa").attr("stroke-width", 1).attr("stroke-dasharray", "2 2");
      contrast.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 3.4)
        .attr("fill", fill).attr("stroke", "white").attr("stroke-width", 1.4);
      contrast.append("text").attr("x", a[0]).attr("y", a[1]).attr("text-anchor", a[0] < c[0] ? "end" : "start")
        .attr("font-size", 13.5).attr("font-weight", 700).attr("fill", fill)
        .attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke").text(txt);
    };
    marker("578", -25, 58, "최상위 · 노르웨이 $49,357", "#08519c");
    marker("180", -12, -18, "최하위 · 콩고민주공화국 $278", "#c0392b");
  }

  // ── 스크롤 스텝 제어 ─────────────────────────
  function focus(ids) {
    const all = !ids || ids === "all";
    focusIds = all ? null : new Set(ids.map(String));
    countries.style("fill-opacity", fillOpFor);
  }
  function annotations(ids) {
    anno.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(d3.select(this).attr("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations([]);

  return { node: svg.node(), focus, annotations };
}
