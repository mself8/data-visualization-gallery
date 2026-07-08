// ============================================================
// CS — 소득×기대수명 궤적 (연결 산점도, D3) — hover + 스크롤리텔링
// x=1인당GDP(로그) · y=기대수명 · 선=1952→2007 5년 간격 경로
// 레퍼런스: The Myth of the Criminal Immigrant — Anna Flagg (The Marshall Project)
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const HL = [
  { key: "United States", label: "미국",     color: "#1c6dd0", dy: 0 },
  { key: "Korea, Rep.",   label: "대한민국", color: "#e8590c", dy: -2 },
  { key: "China",         label: "중국",     color: "#2f9e44", dy: -2 },
  { key: "India",         label: "인도",     color: "#7048e8", dy: 5 },
  { key: "Botswana",      label: "보츠와나", color: "#e03131", dy: 5 },
  { key: "Rwanda",        label: "르완다",   color: "#d6336c", dy: 5 },
];
const fmtX = d => d >= 10000 ? `${d / 10000}만` : d >= 1000 ? `${d / 1000}천` : `${d}`;
const tipHtml = c => {
  const f = c.values[0], l = c.values[c.values.length - 1];
  return `<b>${c.name}</b> · ${c.region}\n1952  ${f.life}세 · $${f.gdppc.toLocaleString()}\n2007  ${l.life}세 · $${l.gdppc.toLocaleString()}`;
};

export function renderConnectedScatter(el, data, opts = {}) {
  const W = 1000, H = 600, m = { top: 30, right: 150, bottom: 52, left: 60 };
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
  const x = d3.scaleLog().domain([240, 60000]).range([m.left, W - m.right]);
  const y = d3.scaleLinear().domain([22, 84]).range([H - m.bottom, m.top]);
  const line = d3.line().x(d => x(d.gdppc)).y(d => y(d.life));
  const tip = opts.thumb ? null : tooltip();

  const byName = new Map(data.countries.map(c => [c.name, c]));
  const hlNames = new Set(HL.map(h => h.key));
  const context = data.countries.filter(c => !hlNames.has(c.name));

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "소득-기대수명 궤적");

  const defs = svg.append("defs");
  defs.append("clipPath").attr("id", "cs-clip").append("rect")
    .attr("x", m.left).attr("y", m.top).attr("width", iw).attr("height", ih);
  defs.append("marker").attr("id", "cs-arrow").attr("viewBox", "0 0 10 10")
    .attr("refX", 8).attr("refY", 5).attr("markerWidth", 7).attr("markerHeight", 7)
    .attr("orient", "auto-start-reverse")
    .append("path").attr("d", "M0,0 L10,5 L0,10 Z").attr("fill", "#495057");

  const xticks = [500, 1000, 2000, 5000, 10000, 20000, 50000], yticks = [30, 40, 50, 60, 70, 80];
  const grid = svg.append("g").attr("class", "grid");
  grid.selectAll("line.gx").data(xticks).join("line").attr("x1", d => x(d)).attr("x2", d => x(d))
    .attr("y1", m.top).attr("y2", H - m.bottom).attr("stroke", "#ece8dd");
  grid.selectAll("line.gy").data(yticks).join("line").attr("x1", m.left).attr("x2", W - m.right)
    .attr("y1", d => y(d)).attr("y2", d => y(d)).attr("stroke", "#ece8dd");

  // 맥락: 142개국 옅은 회색 경로 (hover 가능)
  svg.append("g").attr("class", "context").attr("clip-path", "url(#cs-clip)")
    .selectAll("path").data(context).join("path")
    .attr("d", c => line(c.values)).attr("fill", "none")
    .attr("stroke", "#c9ccd3").attr("stroke-width", 0.9).attr("stroke-opacity", 0.5)
    .attr("stroke-linejoin", "round").attr("stroke-linecap", "round")
    .style("cursor", "pointer")
    .on("mouseenter", function (ev, c) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke", "#343a40").attr("stroke-width", 2).attr("stroke-opacity", 1);
      tip.show(tipHtml(c));
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function () {
      if (!tip) return;
      d3.select(this).attr("stroke", "#c9ccd3").attr("stroke-width", 0.9).attr("stroke-opacity", 0.5);
      tip.hide();
    });

  const axis = svg.append("g").attr("class", "axis");
  axis.selectAll("text.xt").data(xticks).join("text").attr("x", d => x(d)).attr("y", H - m.bottom + 18)
    .attr("text-anchor", "middle").attr("font-size", 12).attr("fill", "#6b7280").text(fmtX);
  axis.selectAll("text.yt").data(yticks).join("text").attr("x", m.left - 10).attr("y", d => y(d) + 4)
    .attr("text-anchor", "end").attr("font-size", 12).attr("fill", "#6b7280").text(d => d);
  axis.append("text").attr("x", W - m.right).attr("y", H - m.bottom + 40).attr("text-anchor", "end")
    .attr("font-size", 13).attr("font-weight", 700).attr("fill", "#3d424b").text("1인당 GDP (US$, 로그 눈금) →");
  axis.append("text").attr("x", 16).attr("y", m.top - 12).attr("font-size", 13).attr("font-weight", 700)
    .attr("fill", "#3d424b").text("↑ 기대수명 (세)");

  // 강조 6개국
  const g = svg.append("g").attr("class", "highlights");
  const hlByKey = new Map();
  HL.forEach(h => {
    const c = byName.get(h.key); if (!c) return;
    const v = c.values, first = v[0], last = v[v.length - 1];
    const gg = g.append("g").attr("data-key", h.key).style("transition", "opacity .5s ease");
    gg.append("path").attr("d", line(v)).attr("fill", "none").attr("stroke", h.color)
      .attr("stroke-width", 2.6).attr("stroke-opacity", 0.95)
      .attr("stroke-linejoin", "round").attr("stroke-linecap", "round").style("cursor", "pointer")
      .on("mouseenter", () => tip && tip.show(tipHtml(c)))
      .on("mousemove", ev => tip && tip.move(ev)).on("mouseleave", () => tip && tip.hide());
    gg.selectAll("circle.yr").data(v).join("circle").attr("cx", d => x(d.gdppc)).attr("cy", d => y(d.life))
      .attr("r", 2.6).attr("fill", h.color).attr("stroke", "white").attr("stroke-width", 0.8);
    gg.append("circle").attr("cx", x(first.gdppc)).attr("cy", y(first.life)).attr("r", 4)
      .attr("fill", "white").attr("stroke", h.color).attr("stroke-width", 2);
    gg.append("circle").attr("cx", x(last.gdppc)).attr("cy", y(last.life)).attr("r", 5.2)
      .attr("fill", h.color).attr("stroke", "white").attr("stroke-width", 1.4);
    gg.append("text").attr("x", x(last.gdppc) + 9).attr("y", y(last.life) + 4 + h.dy)
      .attr("font-size", 14).attr("font-weight", 800).attr("fill", h.color)
      .attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke").text(h.label);
    hlByKey.set(h.key, gg);
  });

  // 주석 (키별 그룹)
  const anno = svg.append("g").attr("class", "anno");
  const mkAnno = id => anno.append("g").attr("data-id", id).style("transition", "opacity .5s ease");
  const march = mkAnno("march");
  march.append("path").attr("d", "M188 150 Q 258 118 335 100").attr("fill", "none")
    .attr("stroke", "#495057").attr("stroke-width", 1.6).attr("marker-end", "url(#cs-arrow)");
  const find = march.append("text").attr("x", 150).attr("y", 96).attr("font-size", 14.5).attr("font-weight", 700)
    .attr("fill", "#343a40").attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke");
  find.append("tspan").attr("x", 150).text("대부분의 나라는");
  find.append("tspan").attr("x", 150).attr("dy", 18).text("부유하고 오래 산다");

  const bots = mkAnno("botswana");
  bots.append("line").attr("x1", 600).attr("y1", 348).attr("x2", 512).attr("y2", 416)
    .attr("stroke", "#9aa0aa").attr("stroke-dasharray", "2 2");
  const bo = bots.append("text").attr("x", 470).attr("y", 430).attr("font-size", 14).attr("font-weight", 600)
    .attr("fill", "#c92a2a").attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke");
  bo.append("tspan").attr("x", 470).text("부유해져도 —");
  bo.append("tspan").attr("x", 470).attr("dy", 18).text("HIV/AIDS로 기대수명 급락");

  const rwan = mkAnno("rwanda");
  rwan.append("line").attr("x1", 224).attr("y1", 528).attr("x2", 258).attr("y2", 470)
    .attr("stroke", "#9aa0aa").attr("stroke-dasharray", "2 2");
  const rw = rwan.append("text").attr("x", 250).attr("y", 458).attr("font-size", 14).attr("font-weight", 600)
    .attr("fill", "#c2255c").attr("stroke", "white").attr("stroke-width", 3.5).attr("paint-order", "stroke");
  rw.append("tspan").attr("x", 250).text("1994 제노사이드로");
  rw.append("tspan").attr("x", 250).attr("dy", 18).text("기대수명 23세까지 추락");

  const key = anno.append("g").attr("transform", "translate(700,455)");
  key.append("circle").attr("r", 4).attr("fill", "white").attr("stroke", "#495057").attr("stroke-width", 2);
  key.append("text").attr("x", 11).attr("y", 4).attr("font-size", 12.5).attr("fill", "#495057").text("1952 (시작)");
  key.append("circle").attr("cy", 24).attr("r", 5.2).attr("fill", "#495057");
  key.append("text").attr("x", 11).attr("y", 28).attr("font-size", 12.5).attr("fill", "#495057").text("2007 (현재)");

  // ── 스크롤 스텝 제어 ─────────────────────────
  function focus(names) {
    const all = !names || names === "all";
    hlByKey.forEach((gg, k) => gg.style("opacity", all || names.includes(k) ? 1 : 0.08));
  }
  function annotations(ids) {
    anno.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(d3.select(this).attr("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations(["march", "botswana", "rwanda"]);

  if (opts.thumb) {
    svg.selectAll("text").remove();
    svg.selectAll(".grid, .axis, .context, .anno").remove();
    defs.remove();
  }
  return { node: svg.node(), focus, annotations };
}
