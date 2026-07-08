// ============================================================
// N11 — 세계 인구 보로노이 트리맵 (weighted Voronoi treemap) — hover + 스크롤리텔링
// 62억 명을 인구 비례 면적의 모자이크로. 대륙=색·경계, 나라=조각.
// 두 조각(중국·인도)이 화면을 지배한다.
// 레퍼런스: What are your chances — Marcelo Duhalde & Kaliz Lee (SCMP), IIB Awards 2024
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import * as vtmod from "https://esm.sh/d3-voronoi-treemap@1";
import { tooltip } from "../js/tooltip.js";
const voronoiTreemap = vtmod.voronoiTreemap || vtmod.default;

const COLOR = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };
const LEG = ["아시아", "아프리카", "아메리카", "유럽", "오세아니아"];   // 인구 비중 순
const KOR = {
  "China": "중국", "India": "인도", "United States": "미국", "Indonesia": "인도네시아",
  "Brazil": "브라질", "Pakistan": "파키스탄", "Bangladesh": "방글라데시", "Nigeria": "나이지리아",
  "Japan": "일본", "Mexico": "멕시코", "Philippines": "필리핀", "Vietnam": "베트남",
  "Germany": "독일", "Egypt": "이집트", "Ethiopia": "에티오피아", "Turkey": "튀르키예",
  "Iran": "이란", "France": "프랑스", "United Kingdom": "영국", "Korea, Rep.": "한국",
};
const popFmt = p => p >= 1e8 ? `${(p / 1e8).toFixed(1)}억` : `${Math.round(p / 1e4).toLocaleString()}만`;

// 결정적 레이아웃을 위한 시드 난수 (mulberry32)
function makeRng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function renderVoronoi(el, data, opts = {}) {
  const W = 1000, H = 800, cx = 500, cy = 372, R = 344;
  const cs = data.countries;
  const tip = opts.thumb ? null : tooltip();

  // 원형 클리핑 폴리곤 (화면상 반시계, 48점)
  const clip = d3.range(48).map(i => {
    const a = -(i / 48) * 2 * Math.PI;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });

  // 대륙 > 국가 2단 계층 → 대륙은 영역, 국가는 조각
  const byRegion = LEG.map(r => ({ region: r, children: cs.filter(c => c.region === r) }))
    .filter(g => g.children.length);
  const root = d3.hierarchy({ children: byRegion }).sum(d => d.pop).sort((a, b) => b.value - a.value);

  const vt = voronoiTreemap().clip(clip);
  if (typeof vt.prng === "function") vt.prng(makeRng(20070707));
  vt(root);

  const total = root.value;
  const leaves = root.leaves().filter(d => d.polygon);
  const ranked = leaves.slice().sort((a, b) => b.value - a.value);
  const giants = ranked.slice(0, 2);                 // 중국·인도
  const giantSet = new Set(giants);
  const top2 = (giants[0].value + giants[1].value) / total;
  const share = {}; LEG.forEach(r => { share[r] = d3.sum(cs.filter(c => c.region === r), d => d.pop) / total; });
  const dstr = poly => "M" + poly.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L") + "Z";

  // hover 툴팁 문구 — 나라별 인구·세계 점유율
  const shareStr = s => s >= 1 ? s.toFixed(1) : s.toFixed(2);
  const mFmt = m => m >= 10 ? Math.round(m).toLocaleString() : m.toFixed(1);
  const cellTip = d => `<b>${KOR[d.data.name] || d.data.name}</b>\n${d.data.region}\n인구 ${mFmt(d.data.pop / 1e6)}백만 · 세계의 ${shareStr(d.value / total * 100)}%`;

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "세계 인구를 인구 비례 면적으로 나눈 보로노이 트리맵");

  // 1) 국가 조각 (대륙색) — hover 대상
  const cellSel = svg.append("g").selectAll("path").data(leaves).join("path")
    .attr("d", d => dstr(d.polygon))
    .attr("fill", d => COLOR[d.data.region] || "#adb5bd")
    .attr("fill-opacity", d => giantSet.has(d) ? 1 : 0.9)
    .attr("stroke", "#fffefb").attr("stroke-width", 0.8).attr("stroke-linejoin", "round")
    .style("cursor", "pointer").style("transition", "opacity .5s ease")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke", "#16181d").attr("stroke-width", 2.4);
      tip.show(cellTip(d));
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function () {
      if (!tip) return;
      d3.select(this).attr("stroke", "#fffefb").attr("stroke-width", 0.8);
      tip.hide();
    });

  // 2) 거인(중국·인도) 강조 외곽선 — hover는 아래 조각이 받도록 pointer-events 차단
  const giantSel = svg.append("g").attr("pointer-events", "none").selectAll("path").data(giants).join("path")
    .attr("d", d => dstr(d.polygon)).attr("fill", "none")
    .attr("stroke", "#16181d").attr("stroke-width", 2.6).attr("stroke-linejoin", "round")
    .style("transition", "opacity .5s ease");

  // 3) 대륙 경계 (굵은 선) — 구조 프레임, 항상 표시
  svg.append("g").attr("pointer-events", "none").selectAll("path").data(root.children.filter(d => d.polygon)).join("path")
    .attr("d", d => dstr(d.polygon)).attr("fill", "none")
    .attr("stroke", "#16181d").attr("stroke-width", 2.2).attr("stroke-opacity", 0.9).attr("stroke-linejoin", "round");

  // 4) 지구 테두리
  if (root.polygon) svg.append("path").attr("pointer-events", "none").attr("d", dstr(root.polygon)).attr("fill", "none")
    .attr("stroke", "#16181d").attr("stroke-width", 1.6);

  // 5) 국가 라벨 (면적 큰 순 상위 14) — 흰 글자 + 어두운 외곽
  const labelG = svg.append("g").attr("font-family", "Pretendard, sans-serif").attr("pointer-events", "none");
  ranked.slice(0, 14).forEach(d => {
    const [lx, ly] = d3.polygonCentroid(d.polygon);
    const area = Math.abs(d3.polygonArea(d.polygon));
    const fs = Math.max(11, Math.min(30, Math.sqrt(area) / 5.4));
    const showPop = area > 2600;
    const g = labelG.append("g").attr("transform", `translate(${lx.toFixed(1)},${ly.toFixed(1)})`)
      .attr("data-name", d.data.name).attr("data-region", d.data.region).style("transition", "opacity .5s ease")
      .attr("text-anchor", "middle").attr("fill", "#fff")
      .attr("stroke", "#16181d").attr("stroke-opacity", 0.32).attr("paint-order", "stroke");
    g.append("text").text(KOR[d.data.name] || d.data.name)
      .attr("dy", showPop ? -1 : fs * 0.34).attr("font-size", fs).attr("font-weight", 800)
      .attr("stroke-width", Math.max(2, fs * 0.1));
    if (showPop) g.append("text").text(popFmt(d.data.pop))
      .attr("dy", fs * 0.95).attr("font-size", fs * 0.6).attr("font-weight", 600)
      .attr("font-family", "ui-monospace, monospace").attr("fill-opacity", 0.95)
      .attr("stroke-width", Math.max(1.6, fs * 0.08));
  });
  const labelSel = labelG.selectAll("g[data-name]");

  // 6) 핵심 발견 주석 (키별 그룹) — giants / asia / africa
  const annoG = svg.append("g").attr("font-family", "Pretendard, sans-serif").attr("pointer-events", "none");
  const annoGroup = id => annoG.append("g").attr("data-id", id).style("transition", "opacity .6s ease");
  const regionCentroid = {};
  root.children.forEach(d => { if (d.polygon) regionCentroid[d.data.region] = d3.polygonCentroid(d.polygon); });

  // giants — 중국·인도 = 세계 인구의 XX% (기존 주석 그대로)
  const gGiants = annoGroup("giants");
  const gc = giants.map(d => d3.polygonCentroid(d.polygon));
  const tx = (gc[0][0] + gc[1][0]) / 2, ty = (gc[0][1] + gc[1][1]) / 2;
  const bx = 20, by = 36, bw = 292, bh = 64;
  gGiants.append("path").attr("d", `M${bx + bw - 8},${by + bh - 6} L${tx.toFixed(1)},${ty.toFixed(1)}`)
    .attr("stroke", "#16181d").attr("stroke-width", 1).attr("stroke-dasharray", "3,3").attr("opacity", 0.55);
  gGiants.append("circle").attr("cx", tx).attr("cy", ty).attr("r", 3).attr("fill", "#16181d");
  gGiants.append("rect").attr("x", bx).attr("y", by).attr("width", bw).attr("height", bh)
    .attr("rx", 9).attr("fill", "#fffefb").attr("stroke", "#16181d").attr("stroke-width", 1.4);
  gGiants.append("text").attr("x", bx + 16).attr("y", by + 26).attr("font-size", 16).attr("font-weight", 800).attr("fill", "#16181d")
    .text("가장 큰 두 조각 = 중국·인도");
  gGiants.append("text").attr("x", bx + 16).attr("y", by + 49).attr("font-size", 14).attr("fill", "#3d424b")
    .html(`세계 인구의 <tspan font-weight="800" fill="#c92a2a" font-size="18">${(top2 * 100).toFixed(1)}%</tspan> · 단 두 나라`);

  // 콜아웃 헬퍼 (대륙 주석 공용)
  function calloutBox(g, x, y, w, h, leadX, leadY, target, title, subHtml) {
    if (target) {
      g.append("path").attr("d", `M${leadX},${leadY} L${target[0].toFixed(1)},${target[1].toFixed(1)}`)
        .attr("stroke", "#16181d").attr("stroke-width", 1).attr("stroke-dasharray", "3,3").attr("opacity", 0.55);
      g.append("circle").attr("cx", target[0]).attr("cy", target[1]).attr("r", 3).attr("fill", "#16181d");
    }
    g.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h)
      .attr("rx", 9).attr("fill", "#fffefb").attr("stroke", "#16181d").attr("stroke-width", 1.4);
    g.append("text").attr("x", x + 16).attr("y", y + 26).attr("font-size", 16).attr("font-weight", 800).attr("fill", "#16181d").text(title);
    g.append("text").attr("x", x + 16).attr("y", y + 49).attr("font-size", 14).attr("fill", "#3d424b").html(subHtml);
    return g;
  }

  // asia — 아시아 = 세계의 61% (우상단 콜아웃)
  calloutBox(annoGroup("asia"), 680, 36, 300, 64, 688, 94, regionCentroid["아시아"],
    "아시아 한 대륙에", `세계의 <tspan font-weight="800" fill="#e8590c" font-size="18">${Math.round(share["아시아"] * 100)}%</tspan> · 인류 10명 중 6명`);

  // africa — 아프리카 = 세계의 XX% (좌하단 콜아웃)
  calloutBox(annoGroup("africa"), 20, 632, 300, 64, 312, 638, regionCentroid["아프리카"],
    "다음 세기의 대륙, 아프리카", `지금은 세계의 <tspan font-weight="800" fill="#2f9e44" font-size="18">${Math.round(share["아프리카"] * 100)}%</tspan> · 가장 빠르게 성장`);

  // 7) 대륙 범례 + 총계 푸터
  const legG = svg.append("g").attr("font-family", "Pretendard, sans-serif").attr("pointer-events", "none");
  const items = LEG.map(r => ({ r, label: `${r} ${Math.round(share[r] * 100)}%` }));
  const gap = 26, sw = 13;
  const widths = items.map(it => sw + 7 + it.label.length * 14);
  const totalW = d3.sum(widths) + gap * (items.length - 1);
  let x = (W - totalW) / 2;
  items.forEach((it, i) => {
    const g = legG.append("g").attr("transform", `translate(${x.toFixed(1)},748)`);
    g.append("rect").attr("width", sw).attr("height", sw).attr("rx", 2).attr("y", -11).attr("fill", COLOR[it.r]);
    g.append("text").attr("x", sw + 7)
      .attr("font-size", it.r === "아시아" ? 15 : 14).attr("font-weight", it.r === "아시아" ? 800 : 600)
      .attr("fill", "#3d424b").text(it.label);
    x += widths[i] + gap;
  });
  legG.append("text").attr("x", W / 2).attr("y", 782).attr("text-anchor", "middle")
    .attr("font-size", 12.5).attr("fill", "#6b7280")
    .text(`총 ${(total / 1e8).toFixed(1)}억 명 · ${cs.length}개국 · 면적 = 인구`);

  // ── 스크롤 스텝 제어 ─────────────────────────
  // focus(keys): 대륙명 또는 국가명(영문 key) 매칭 조각만 강조, 나머지는 흐리게
  function focus(keys) {
    const all = !keys || keys === "all";
    const on = d => all || keys.includes(d.data.region) || keys.includes(d.data.name);
    cellSel.style("opacity", d => on(d) ? 1 : 0.1);
    giantSel.style("opacity", d => on(d) ? 1 : 0.1);
    labelSel.style("opacity", function () {
      const nm = this.getAttribute("data-name"), rg = this.getAttribute("data-region");
      return all || keys.includes(rg) || keys.includes(nm) ? 1 : 0.1;
    });
  }
  function annotations(ids) {
    annoG.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(this.getAttribute("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations(["giants"]);

  // 8) 썸네일: 텍스트·주석·범례 제거 → 색 모자이크만
  if (opts.thumb) { annoG.remove(); legG.remove(); svg.selectAll("text").remove(); }
  return { node: svg.node(), focus, annotations };
}
