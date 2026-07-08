// ============================================================
// N-Dubois — 인구 대 부(富) 방사형 막대 (W.E.B. Du Bois 1900 헌정)
// 대륙별 두 개의 방사형 막대: 세계 인구 비중 vs 세계 소득(부) 비중.
// 진한 막대 = 인구 비중, 옅은 막대 = 소득 비중(1인당GDP×인구).
// hover 툴팁 + 스크롤리텔링 focus()/annotations() 스텝 API
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

// Du Bois earthy palette — 대륙(인구순)별 지정
const PAL  = { "아시아": "#c1272d", "아프리카": "#2e5e3a", "아메리카": "#e8b023", "유럽": "#1c3f6e", "오세아니아": "#4a3826" };
const DARK = { "아시아": "#a51f1f", "아프리카": "#245030", "아메리카": "#9c6b00", "유럽": "#17365f", "오세아니아": "#3a2a1c" };
const BG = "#f0e2c8", INK = "#2a2118", GUIDE = "#8a7550";

const rad = d => d * Math.PI / 180;
const fmtPop = v => v >= 1e8 ? (v / 1e8).toFixed(1) + "억" : Math.round(v / 1e4).toLocaleString() + "만";
const fmtPct = v => (v < 10 ? v.toFixed(1) : Math.round(v)) + "%";
const fmtInc = v => "$" + Math.round(v).toLocaleString();
const tipHtml = d => `<b>${d.name}</b>\n인구 ${fmtPct(d.popShare)} · 부 ${fmtPct(d.incShare)}\n1인당 GDP ${fmtInc(d.gdppc)}`;

export function renderDuBois(el, data, opts = {}) {
  const W = 1000, H = 780, cx = 500, cy = 380;
  const r0 = 52, maxR = 286, MAXS = 65, SPAN = maxR - r0, g = 6;
  const rr = s => Math.max(r0 + (s / MAXS) * SPAN, r0 + 3);   // 비중(%) → 반지름
  const tip = opts.thumb ? null : tooltip();

  // ── 대륙 집계: 인구합 · 총소득(1인당GDP×인구) → 인구가중 평균소득
  const agg = {};
  for (const c of data.countries) {
    const a = agg[c.region] || (agg[c.region] = { pop: 0, gdp: 0 });
    a.pop += c.pop; a.gdp += c.gdppc * c.pop;
  }
  const cont = Object.entries(agg).map(([name, a]) => ({ name, pop: a.pop, gdp: a.gdp, gdppc: a.gdp / a.pop }));
  const totPop = d3.sum(cont, d => d.pop), totGdp = d3.sum(cont, d => d.gdp);
  cont.forEach(d => { d.popShare = d.pop / totPop * 100; d.incShare = d.gdp / totGdp * 100; });
  cont.sort((a, b) => b.pop - a.pop);
  cont.forEach((d, i) => { d.mid = i * 72 + 36; d.s0 = i * 72 + g / 2; d.e0 = i * 72 + 72 - g / 2; });

  // ── SVG + 종이 배경 + 플레이트 테두리
  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "Pretendard, sans-serif")
    .attr("role", "img").attr("aria-label", "대륙별 인구 대 부 방사형 막대");
  svg.append("rect").attr("width", W).attr("height", H).attr("fill", BG);
  svg.append("rect").attr("x", 12).attr("y", 12).attr("width", W - 24).attr("height", H - 24)
    .attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4).attr("opacity", .55);

  const G = svg.append("g").attr("transform", `translate(${cx},${cy})`);

  // ── 눈금(minimal grid): 동심 점선 + 상단 % 라벨
  const guides = G.append("g").attr("class", "guides");
  guides.append("circle").attr("r", maxR).attr("fill", "none").attr("stroke", INK).attr("stroke-width", .8).attr("opacity", .28);
  guides.append("circle").attr("r", r0).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1).attr("opacity", .45);
  guides.append("circle").attr("r", 3).attr("fill", INK);
  [10, 20, 30, 40, 50, 60].forEach(s => {
    guides.append("circle").attr("r", rr(s)).attr("fill", "none")
      .attr("stroke", GUIDE).attr("stroke-width", .8).attr("stroke-dasharray", "2 4").attr("opacity", .85);
    guides.append("text").attr("x", 0).attr("y", -rr(s)).attr("dy", "0.32em").attr("text-anchor", "middle")
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", GUIDE)
      .attr("stroke", BG).attr("stroke-width", 3).attr("paint-order", "stroke").text(s + "%");
  });

  // ── 대륙별 그룹(연결선 + 방사형 막대 2개 + 직접 라벨) : focus 단위 + hover
  const labelR = 302;
  const arc = d3.arc();
  const plot = G.append("g").attr("class", "continents");
  const gByKey = new Map();
  cont.forEach(d => {
    const col = PAL[d.name] || "#8a7a5c";
    const sn = Math.sin(rad(d.mid)), cs = Math.cos(rad(d.mid));
    const gg = plot.append("g").attr("data-key", d.name).style("transition", "opacity .5s ease");

    // 연결선(막대 끝 → 라벨)
    const r1 = Math.max(rr(d.popShare), rr(d.incShare)) + 4, r2 = labelR - 6;
    gg.append("line").attr("class", "connector")
      .attr("x1", r1 * sn).attr("y1", -r1 * cs).attr("x2", r2 * sn).attr("y2", -r2 * cs)
      .attr("stroke", INK).attr("stroke-width", .7).attr("opacity", .35);

    // 인구 막대(진한) / 소득 막대(옅은)
    const popPath = gg.append("path").attr("d", arc({
      innerRadius: r0, outerRadius: rr(d.popShare), startAngle: rad(d.s0), endAngle: rad(d.mid - 0.7),
    })).attr("fill", col).attr("stroke", BG).attr("stroke-width", .8).style("cursor", "pointer");
    const incPath = gg.append("path").attr("d", arc({
      innerRadius: r0, outerRadius: rr(d.incShare), startAngle: rad(d.mid + 0.7), endAngle: rad(d.e0),
    })).attr("fill", col).attr("fill-opacity", .40).attr("stroke", INK).attr("stroke-width", .9)
      .attr("stroke-opacity", .55).style("cursor", "pointer");

    // hover: 대륙 강조 + 툴팁
    const enter = () => {
      if (!tip) return;
      gg.raise();
      popPath.attr("stroke", INK).attr("stroke-width", 1.8);
      incPath.attr("stroke-width", 1.8).attr("stroke-opacity", .95);
      tip.show(tipHtml(d));
    };
    const leave = () => {
      if (!tip) return;
      popPath.attr("stroke", BG).attr("stroke-width", .8);
      incPath.attr("stroke-width", .9).attr("stroke-opacity", .55);
      tip.hide();
    };
    popPath.on("mouseenter", enter).on("mousemove", ev => tip && tip.move(ev)).on("mouseleave", leave);
    incPath.on("mouseenter", enter).on("mousemove", ev => tip && tip.move(ev)).on("mouseleave", leave);

    // 직접 라벨(대륙명 + 인구·비중·평균소득)
    const lx = labelR * sn, ly = -labelR * cs;
    const anc = sn > 0.15 ? "start" : sn < -0.15 ? "end" : "middle";
    gg.append("text").attr("x", lx).attr("y", ly).attr("text-anchor", anc)
      .attr("font-size", 17).attr("font-weight", 800).attr("fill", DARK[d.name] || INK)
      .attr("letter-spacing", "-.01em").text(d.name);
    gg.append("text").attr("x", lx).attr("y", ly + 18).attr("text-anchor", anc)
      .attr("font-size", 12.5).attr("font-weight", 600).attr("fill", INK).attr("opacity", .82)
      .text(`${fmtPop(d.pop)} · ${fmtPct(d.popShare)} · ${fmtInc(d.gdppc)}`);

    gByKey.set(d.name, gg);
  });

  // ── 범례(읽는 법) 좌상단
  const lg = svg.append("g").attr("class", "legend").attr("transform", "translate(34,40)");
  lg.append("text").attr("font-size", 12).attr("font-weight", 800).attr("letter-spacing", ".14em").attr("fill", INK).text("읽는 법");
  const key = (y, op, t) => {
    lg.append("rect").attr("x", 0).attr("y", y - 11).attr("width", 15).attr("height", 15).attr("rx", 2)
      .attr("fill", "#b23b2e").attr("fill-opacity", op).attr("stroke", INK).attr("stroke-width", op < 1 ? .9 : 0).attr("stroke-opacity", .55);
    lg.append("text").attr("x", 23).attr("y", y).attr("font-size", 13).attr("fill", INK).text(t);
  };
  key(24, 1, "세계 인구에서의 비중");
  key(46, .40, "세계 소득(부)에서의 비중");

  // ── 손 주석(키별 그룹): 서구 부 집중 · 아프리카 정반대
  const anno = svg.append("g").attr("class", "anno");
  const mkAnno = id => anno.append("g").attr("data-id", id).style("transition", "opacity .6s ease");

  // 서구 3대륙 — 인구 24%, 부 60%
  const west = cont.filter(d => ["아메리카", "유럽", "오세아니아"].includes(d.name));
  const wPop = d3.sum(west, d => d.popShare), wInc = d3.sum(west, d => d.incShare);
  const am = cont.find(d => d.name === "아메리카") || cont[0];
  const tipR = rr(am.incShare), tipA = rad(am.mid + 16);
  const tx = cx + tipR * Math.sin(tipA), ty = cy - tipR * Math.cos(tipA);
  const gWest = mkAnno("west");
  gWest.append("path").attr("d", `M600,592 Q536,600 ${tx.toFixed(0)},${ty.toFixed(0)}`)
    .attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.2).attr("opacity", .7);
  gWest.append("circle").attr("cx", tx).attr("cy", ty).attr("r", 2.6).attr("fill", INK);
  gWest.append("text").attr("x", 606).attr("y", 576).attr("font-size", 12.5).attr("font-weight", 700)
    .attr("letter-spacing", ".12em").attr("fill", INK).attr("opacity", .8).text("서구 · 아메리카 유럽 오세아니아");
  gWest.append("text").attr("x", 604).attr("y", 604).attr("font-size", 22).attr("font-weight", 800)
    .attr("fill", "#a51f1f").text(`인구 ${Math.round(wPop)}% → 부 ${Math.round(wInc)}%`);

  // 아프리카 — 인구 15%, 부 4% (우상단 여백에서 소득 막대 끝을 가리킴)
  const af = cont.find(d => d.name === "아프리카");
  if (af) {
    const aR = rr(af.incShare), aA = rad(af.mid + 16);
    const ax = cx + aR * Math.sin(aA), ay = cy - aR * Math.cos(aA);
    const gAf = mkAnno("africa");
    gAf.append("path").attr("d", `M900,296 Q740,346 ${ax.toFixed(0)},${ay.toFixed(0)}`)
      .attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.2).attr("opacity", .7);
    gAf.append("circle").attr("cx", ax).attr("cy", ay).attr("r", 2.6).attr("fill", INK);
    gAf.append("text").attr("x", 966).attr("y", 252).attr("text-anchor", "end").attr("font-size", 12.5).attr("font-weight", 700)
      .attr("letter-spacing", ".12em").attr("fill", INK).attr("opacity", .8).text("아프리카");
    gAf.append("text").attr("x", 966).attr("y", 282).attr("text-anchor", "end").attr("font-size", 22).attr("font-weight", 800)
      .attr("fill", "#245030").text(`인구 ${Math.round(af.popShare)}% → 부 ${Math.round(af.incShare)}%`);
  }

  // ── 플레이트 캡션(하단 좌측)
  svg.append("g").attr("class", "plate").attr("transform", `translate(34,${H - 34})`)
    .append("text").attr("font-size", 12).attr("font-weight", 800).attr("letter-spacing", ".18em").attr("fill", INK)
    .text("THE DISTRIBUTION OF PEOPLE & WEALTH · 2007");

  // ── 스크롤 스텝 제어 ─────────────────────────
  function focus(keys) {
    const all = !keys || keys === "all";
    gByKey.forEach((gg, name) => gg.style("opacity", all || keys.includes(name) ? 1 : 0.1));
  }
  function annotations(ids) {
    anno.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(d3.select(this).attr("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations(["west", "africa"]);

  if (opts.thumb) {   // 썸네일: 텍스트·눈금·범례·주석·연결선 제거 → 색 막대만
    svg.selectAll(".guides,.legend,.anno,.plate,.connector").remove();
    svg.selectAll("text").remove();
  }
  return { node: svg.node(), focus, annotations };
}
