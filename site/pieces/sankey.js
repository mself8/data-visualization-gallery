// ============================================================
// N11 — 세계 인구의 소득 사다리 (D3 Sankey)
// 왼쪽=대륙(너비=인구), 오른쪽=1인당 소득 계층.
// 리본 색=출발 대륙. 발견: 인류의 절반이 '아시아·중저소득' 한 줄기.
// ============================================================
import { sankey, sankeyLinkHorizontal } from "https://esm.sh/d3-sankey@0.12";
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const REGION = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };

export function renderSankey(el, data, opts = {}) {
  const W = 1000, H = 560;
  const HERO_S = 0, HERO_T = 6;                        // 아시아 → 중저소득 (세계 인구의 절반)
  const total = d3.sum(data.links, d => d.value);      // 6252 (백만 명)

  // 라벨 자리를 위해 좌우 여백을 크게 잡는다(에디토리얼: 범례 대신 직접 라벨)
  const sk = sankey().nodeWidth(16).nodePadding(14)
    .extent([[178, 46], [W - 196, H - 18]]);
  const { nodes, links } = sk({
    nodes: data.nodes.map(d => ({ ...d })),
    links: data.links.map(d => ({ ...d })),
  });

  const isHero = l => l.source.index === HERO_S && l.target.index === HERO_T;
  const eok = v => (v / 100).toFixed(1);               // 백만 → 억
  const pct = v => Math.round(v / total * 100);
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "대륙별 인구가 소득 계층으로 흐르는 생키 다이어그램");

  // ── 리본(링크) ── 얇은 흐름 먼저, 굵은 주인공 흐름을 맨 위에
  svg.append("g").attr("fill", "none")
    .selectAll("path")
    .data(links.slice().sort((a, b) => a.value - b.value))
    .join("path")
    .attr("d", sankeyLinkHorizontal())
    .attr("stroke", d => REGION[d.source.name])
    .attr("stroke-width", d => Math.max(1, d.width))
    .attr("stroke-opacity", d => isHero(d) ? 0.82 : 0.34)
    .style("cursor", "pointer")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      d3.select(this).raise().attr("stroke-opacity", 0.9);
      tip.show(`${d.source.name} → ${d.target.name}\n${d.value.toLocaleString()}백만명`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, d) {
      if (!tip) return;
      d3.select(this).attr("stroke-opacity", isHero(d) ? 0.82 : 0.34);
      tip.hide();
    });

  // ── 노드(막대) ── 대륙=팔레트, 소득=중성 회색(주인공 계층만 진하게)
  svg.append("g").selectAll("rect").data(nodes).join("rect")
    .attr("x", d => d.x0).attr("y", d => d.y0)
    .attr("width", d => d.x1 - d.x0)
    .attr("height", d => Math.max(1, d.y1 - d.y0))
    .attr("rx", 2)
    .attr("fill", d => d.index <= 4 ? REGION[d.name]
      : d.index === HERO_T ? "#343a40" : "#c2c7cf")
    .style("cursor", "pointer")
    .on("mouseenter", (ev, d) => tip && tip.show(`<b>${d.name}</b>\n${d.value.toLocaleString()}백만명`))
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", () => tip && tip.hide());

  if (opts.thumb) { svg.selectAll("text").remove(); return svg.node(); }

  // ── 컬럼 헤더 ──
  const lx0 = nodes[0].x0, rx1 = nodes[5].x1;
  svg.append("text").attr("x", lx0 - 12).attr("y", 24).attr("text-anchor", "end")
    .attr("font-size", 12.5).attr("font-weight", 700).attr("letter-spacing", ".02em")
    .attr("fill", "#868e96").text("대륙 · 인구 규모");
  svg.append("text").attr("x", rx1 + 12).attr("y", 24).attr("text-anchor", "start")
    .attr("font-size", 12.5).attr("font-weight", 700).attr("letter-spacing", ".02em")
    .attr("fill", "#868e96").text("소득 계층 · 1인당 GDP");

  // ── 대륙 라벨(왼쪽 바깥, 오른쪽 정렬) ──
  const left = svg.append("g").attr("text-anchor", "end");
  nodes.filter(d => d.index <= 4).forEach(d => {
    const g = left.append("g").attr("transform", `translate(${d.x0 - 12},${(d.y0 + d.y1) / 2})`);
    g.append("text").attr("dy", "-0.15em").attr("font-size", 15).attr("font-weight", 800)
      .attr("fill", REGION[d.name]).text(d.name);
    g.append("text").attr("dy", "1.15em").attr("font-size", 12.5).attr("font-weight", 500)
      .attr("fill", "#6b7280").text(`${eok(d.value)}억 명`);
  });

  // ── 소득 라벨(오른쪽 바깥, 왼쪽 정렬) ── 주인공 계층만 강조
  const right = svg.append("g").attr("text-anchor", "start");
  nodes.filter(d => d.index >= 5).forEach(d => {
    const hero = d.index === HERO_T;
    const g = right.append("g").attr("transform", `translate(${d.x1 + 12},${(d.y0 + d.y1) / 2})`);
    g.append("text").attr("dy", "-0.15em")
      .attr("font-size", hero ? 15 : 13.5).attr("font-weight", hero ? 800 : 600)
      .attr("fill", hero ? "#16181d" : "#6b7280").text(d.name);
    g.append("text").attr("dy", "1.2em").attr("font-size", 12.5)
      .attr("font-weight", hero ? 700 : 500).attr("fill", hero ? "#343a40" : "#9aa0aa")
      .text(`${eok(d.value)}억 · 세계의 ${pct(d.value)}%`);
  });

  // ── 핵심 주석(손 주석): 주인공 리본 한 줄기 ──
  const hero = links.find(isHero);
  const hx = (hero.source.x1 + hero.target.x0) / 2;
  const hy = (hero.y0 + hero.y1) / 2;
  const an = svg.append("g").attr("text-anchor", "middle").attr("paint-order", "stroke")
    .attr("stroke", "#fffefb").attr("stroke-width", 4).attr("stroke-linejoin", "round");
  an.append("text").attr("x", hx).attr("y", hy - 8).attr("font-size", 17).attr("font-weight", 800)
    .attr("fill", "#16181d").text("아시아 · 중저소득 한 줄기");
  an.append("text").attr("x", hx).attr("y", hy + 15).attr("font-size", 14).attr("font-weight", 700)
    .attr("fill", "#c92a2a").text(`${eok(hero.value)}억 명 — 세계 인구의 절반`);

  return svg.node();
}
