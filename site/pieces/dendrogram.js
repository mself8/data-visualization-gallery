// ============================================================
// N11 — 세계 계통수 (D3 radial dendrogram / tree of life)
// 세계 → 5대륙 → 142개국. '가지 굵기(국가 수)'로 본 세계.
// 레퍼런스: The Collapse of Insects — Reuters Graphics (2023)
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const COLOR = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };
const CONT_ORDER = ["아시아", "유럽", "아프리카", "아메리카", "오세아니아"];
const KOR = {
  "China": "중국", "India": "인도", "Indonesia": "인도네시아", "Pakistan": "파키스탄",
  "Bangladesh": "방글라데시", "Japan": "일본", "Korea, Rep.": "한국",
  "Germany": "독일", "Turkey": "터키", "France": "프랑스", "United Kingdom": "영국",
  "Italy": "이탈리아", "Spain": "스페인",
  "Nigeria": "나이지리아", "Egypt": "이집트", "Ethiopia": "에티오피아",
  "Congo, Dem. Rep.": "콩고민주공화국", "South Africa": "남아공",
  "United States": "미국", "Brazil": "브라질", "Mexico": "멕시코", "Argentina": "아르헨티나", "Canada": "캐나다",
  "Australia": "호주", "New Zealand": "뉴질랜드",
};
const fmtPop = p => p >= 1e8 ? `${(p / 1e8).toFixed(1)}억 명` : `${Math.round(p / 1e4).toLocaleString()}만 명`;
const leafTip = d => `<b>${KOR[d.data.name] || d.data.name}</b>\n${d.data.region}\n인구 ${fmtPop(d.data.pop)}`;

export function renderDendrogram(el, data, opts = {}) {
  const W = 1000, H = 1000, cx = W / 2, cy = H / 2, radius = 285;
  const tip = opts.thumb ? null : tooltip();

  // ── 계층 구성: 세계 → 대륙 → 국가(잎) ──
  const byRegion = d3.group(data.countries, d => d.region);
  const children = CONT_ORDER.filter(r => byRegion.has(r)).map(r => ({
    name: r, region: r,
    children: byRegion.get(r).slice().sort((a, b) => b.pop - a.pop),  // 인구 큰 순(라벨 후보가 가지 시작에)
  }));
  const root = d3.hierarchy({ name: "세계", children });

  // 방사형 클러스터 배치 — 서로 다른 대륙 사이엔 2배 간격(대가지 분리)
  d3.cluster().size([2 * Math.PI, radius]).separation((a, b) => (a.parent === b.parent ? 1 : 2))(root);
  // 첫/마지막 잎이 12시에서 겹치지 않도록 각도를 살짝 수축(윗변 이음새 gap)
  const shrink = 0.972, seam = Math.PI * (1 - shrink);
  root.each(d => { d.x = d.x * shrink + seam; });

  const leaves = root.leaves();
  const rPop = d3.scaleSqrt().domain([0, d3.max(leaves, d => d.data.pop)]).range([0, 9]);
  const linkGen = d3.linkRadial().angle(d => d.x).radius(d => d.y);
  const XY = (x, y) => [Math.cos(x - Math.PI / 2) * y, Math.sin(x - Math.PI / 2) * y];
  // 방사형 텍스트: 각 잎/대륙 라벨을 반지름 방향으로 눕히고, 왼쪽 반원은 뒤집어 정립
  const radial = (x, rr, off) => {
    const flip = x >= Math.PI;
    return {
      transform: `rotate(${x * 180 / Math.PI - 90}) translate(${rr},0)${flip ? " rotate(180)" : ""}`,
      x: flip ? -off : off, anchor: flip ? "end" : "start",
    };
  };

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "세계 계통수: 대륙을 큰 가지로, 국가를 잎으로 그린 방사형 덴드로그램")
    .attr("font-family", "Pretendard, sans-serif");
  const g = svg.append("g").attr("transform", `translate(${cx},${cy})`);

  // ── 아프리카(주인공) 강조 부채꼴(가장 뒤) ──
  const afr = root.children.find(d => d.data.region === "아프리카");
  const oce = root.children.find(d => d.data.region === "오세아니아");
  const axs = afr.leaves().map(l => l.x);
  const a0 = d3.min(axs), a1 = d3.max(axs);
  g.append("path")
    .attr("d", d3.arc()({ innerRadius: 0, outerRadius: radius + 6, startAngle: a0 - 0.03, endAngle: a1 + 0.03 }))
    .attr("fill", COLOR["아프리카"]).attr("fill-opacity", 0.06).attr("data-region", "아프리카");

  // ── 가지(links): 대륙색으로, 뿌리→대륙은 굵은 원가지 ──
  g.append("g").attr("fill", "none")
    .selectAll("path").data(root.links()).join("path")
    .attr("d", linkGen)
    .attr("data-region", d => d.target.data.region)
    .attr("stroke", d => COLOR[d.target.data.region] || "#c9ccd3")
    .attr("stroke-width", d => (d.target.depth === 1 ? 2.4 : 0.9))
    .attr("stroke-opacity", d => (d.target.depth === 1 ? 0.92 : 0.5))
    .attr("stroke-linecap", "round");

  // ── 잎(국가): 대륙색 점, 크기=인구 ──
  g.append("g").selectAll("circle").data(leaves).join("circle")
    .attr("transform", d => `translate(${XY(d.x, d.y)})`)
    .attr("data-region", d => d.data.region)
    .attr("r", d => Math.max(1.6, rPop(d.data.pop)))
    .attr("fill", d => COLOR[d.data.region]).attr("fill-opacity", 0.92)
    .attr("stroke", "#faf8f3").attr("stroke-width", 0.6)
    .style("cursor", "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke", "#16181d").attr("stroke-width", 1.5)
        .attr("r", Math.max(1.6, rPop(d.data.pop)) + 2.4);
      tip.show(leafTip(d));
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, d) {
      if (!tip) return;
      d3.select(this).attr("stroke", "#faf8f3").attr("stroke-width", 0.6)
        .attr("r", Math.max(1.6, rPop(d.data.pop)));
      tip.hide();
    });

  // ── 주석 리더(라벨보다 먼저 그려 halo 아래로 자연스럽게) ──
  // 아프리카 호의 25% 지점(대륙 라벨=중앙, 대국 라벨=시작단 을 모두 피한 빈 반경) 쪽으로 리더를 건다
  const annoAngle = a0 + (a1 - a0) * 0.25;
  const aa = annoAngle - Math.PI / 2, dir = [Math.cos(aa), Math.sin(aa)], tang = [-Math.sin(aa), Math.cos(aa)];
  const annoR = radius + 130;
  const R0 = [dir[0] * (radius + 3), dir[1] * (radius + 3)];
  const P0 = [dir[0] * (annoR - 34), dir[1] * (annoR - 34)];
  const cp = [(R0[0] + P0[0]) / 2 + tang[0] * 16, (R0[1] + P0[1]) / 2 + tang[1] * 16];
  g.append("path").attr("class", "anno").attr("data-id", "africa").attr("d", `M${R0} Q${cp} ${P0}`)
    .attr("fill", "none").attr("stroke", "#9aa0aa").attr("stroke-width", 1).attr("stroke-dasharray", "2 2");
  g.append("circle").attr("class", "anno").attr("data-id", "africa").attr("transform", `translate(${R0})`).attr("r", 2.6).attr("fill", COLOR["아프리카"]);

  // ── 잎 라벨: 대륙별 인구 상위 + 한국만(나머지는 점으로 침묵) ──
  const labelSet = new Set();
  root.children.forEach(c => c.children.slice(0, c.data.region === "오세아니아" ? 2 : 3).forEach(l => labelSet.add(l)));
  const kor = leaves.find(d => d.data.name === "Korea, Rep."); if (kor) labelSet.add(kor);
  g.append("g").selectAll("text").data([...labelSet]).join("text")
    .attr("data-region", d => d.data.region)
    .each(function (d) {
      const t = radial(d.x, radius, 13);
      d3.select(this).attr("transform", t.transform).attr("x", t.x).attr("text-anchor", t.anchor);
    })
    .attr("dy", "0.31em").attr("font-size", 10.5).attr("font-weight", 600)
    .attr("fill", d => d3.color(COLOR[d.data.region]).darker(0.9))
    .attr("stroke", "#faf8f3").attr("stroke-width", 2.6).attr("paint-order", "stroke")
    .text(d => KOR[d.data.name] || d.data.name);

  // ── 대륙 라벨(대가지 캡): 이름 · 국가 수 ──
  root.children.forEach(c => {
    const xs = c.leaves().map(l => l.x), mid = (d3.min(xs) + d3.max(xs)) / 2;
    const isAfr = c.data.region === "아프리카";
    const t = radial(mid, radius + 54, 8);
    g.append("text").attr("data-region", c.data.region).attr("transform", t.transform).attr("x", t.x).attr("text-anchor", t.anchor)
      .attr("dy", "0.31em").attr("font-weight", isAfr ? 800 : 700).attr("font-size", isAfr ? 16 : 13)
      .attr("fill", d3.color(COLOR[c.data.region]).darker(0.6))
      .attr("stroke", "#faf8f3").attr("stroke-width", 3).attr("paint-order", "stroke")
      .text(`${c.data.region} · ${c.children.length}개국`);
  });

  // ── 중심 허브 ──
  g.append("circle").attr("r", 19).attr("fill", "#faf8f3");
  g.append("text").attr("text-anchor", "middle").attr("dy", "0.34em")
    .attr("font-weight", 800).attr("font-size", 15).attr("fill", "#16181d").text("세계");

  // ── 주석 텍스트(최상단): 핵심 발견 ──
  const ratio = Math.round(afr.children.length / oce.children.length);
  const at = g.append("text").attr("class", "anno").attr("data-id", "africa")
    .attr("text-anchor", dir[0] >= 0 ? "start" : "end")
    .attr("transform", `translate(${dir[0] * annoR},${dir[1] * annoR})`);
  at.append("tspan").attr("x", 0).attr("font-size", 12.5).attr("fill", "#6b7280").text("142개국을 대륙으로 묶으면,");
  at.append("tspan").attr("x", 0).attr("dy", "1.5em").attr("font-size", 15.5).attr("font-weight", 800).attr("fill", "#16181d").text("가장 큰 가지는 아프리카");
  at.append("tspan").attr("x", 0).attr("dy", "1.45em").attr("font-size", 12.5).attr("fill", "#6b7280").text(`— ${afr.children.length}개국, 오세아니아의 ${ratio}배`);

  // ── 스크롤 스텝 제어: 대륙 가지 강조(focus) · 주석 토글(annotations) ──
  function focus(keys) {
    const all = !keys || keys === "all";
    const set = all ? null : new Set(Array.isArray(keys) ? keys : [keys]);
    g.selectAll("[data-region]").style("opacity", function () {
      return all || set.has(this.getAttribute("data-region")) ? 1 : 0.1;
    });
  }
  function annotations(ids) {
    const set = new Set(ids || []);
    svg.selectAll(".anno").style("opacity", function () {
      return set.has(this.getAttribute("data-id")) ? 1 : 0;
    });
  }
  g.selectAll("[data-region]").style("transition", "opacity .5s ease");
  focus("all"); annotations(["africa"]);

  // ── 썸네일: 글자/주석 제거, 색면(부채꼴·가지·잎)만 ──
  if (opts.thumb) { svg.selectAll("text").remove(); svg.selectAll(".anno").remove(); }
  return { node: svg.node(), focus, annotations };
}
