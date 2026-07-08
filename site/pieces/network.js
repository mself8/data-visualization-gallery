// ============================================================
// N8 — 국경의 그물 (force-directed adjacency network) — hover + 스크롤리텔링
// 노드 = 나라, 링크 = 서로 맞닿은 육지 국경.
// 노드의 크기·색 = 이웃 국가 수(차수). 러시아·중국이 각 14개국과 접한 최대 허브.
// 정적 배치: 350틱 실행 후 정지하고 한 번 그린다(애니메이션 없음).
// 레퍼런스: Zoonotic Web — Liuhuaying Yang (Complexity Science Hub Vienna)
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import * as topojson from "https://esm.sh/topojson-client@3";
import { tooltip } from "../js/tooltip.js";

const KO = {
  "Russia": "러시아", "China": "중국", "Brazil": "브라질",
  "Germany": "독일", "Dem. Rep. Congo": "콩고민주공화국"
};
const ISLAND_KO = {
  "Antarctica": "남극", "Australia": "호주", "Bahamas": "바하마", "Cuba": "쿠바",
  "Falkland Is.": "포클랜드", "Fiji": "피지", "Fr. S. Antarctic Lands": "프랑스령",
  "Greenland": "그린란드", "Iceland": "아이슬란드", "Jamaica": "자메이카", "Japan": "일본",
  "Madagascar": "마다가스카르", "New Caledonia": "뉴칼레도니아", "New Zealand": "뉴질랜드",
  "Philippines": "필리핀", "Puerto Rico": "푸에르토리코", "Solomon Is.": "솔로몬",
  "Sri Lanka": "스리랑카", "Taiwan": "대만", "Trinidad and Tobago": "트리니다드", "Vanuatu": "바누아투"
};
// 아프리카 대륙 국가(육지 국경 보유 50개국) — 스크롤 step 3 클러스터 강조용
export const AFRICA = new Set([
  "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cameroon",
  "Central African Rep.", "Chad", "Congo", "Dem. Rep. Congo", "Djibouti", "Egypt",
  "Eq. Guinea", "Eritrea", "Ethiopia", "Gabon", "Gambia", "Ghana", "Guinea",
  "Guinea-Bissau", "Côte d'Ivoire", "Kenya", "Lesotho", "Liberia", "Libya", "Malawi",
  "Mali", "Mauritania", "Morocco", "Mozambique", "Namibia", "Niger", "Nigeria",
  "Rwanda", "S. Sudan", "Senegal", "Sierra Leone", "Somalia", "Somaliland",
  "South Africa", "Sudan", "Tanzania", "Togo", "Tunisia", "Uganda", "W. Sahara",
  "Zambia", "Zimbabwe", "eSwatini"
]);

export function renderNetwork(el, data, opts = {}) {
  const W = 1000, H = 680;
  const GY0 = 90, GY1 = H - 66, PAD = 46;   // 그래프 배치 영역(상단=주석, 하단=범례 여백)
  const tip = opts.thumb ? null : tooltip();

  // ── 그래프 구성 ────────────────────────────────
  const geoms = data.objects.countries.geometries;
  const nodes = geoms.map((g, i) => ({ id: i, name: g.properties.name }));
  const nb = topojson.neighbors(geoms);
  const links = [];
  nb.forEach((list, i) => list.forEach(j => { if (j > i) links.push({ source: i, target: j }); }));

  const deg = new Array(nodes.length).fill(0);
  links.forEach(l => { deg[l.source]++; deg[l.target]++; });
  nodes.forEach(n => (n.deg = deg[n.id]));
  const drawNodes = nodes.filter(n => n.deg > 0);   // 육지 국경이 없는 섬나라(차수 0)는 제외
  const islands = nodes.filter(n => n.deg === 0);    // 그물 밖 — step 4에서만 등장
  const maxDeg = d3.max(drawNodes, n => n.deg);

  // ── 스케일: 차수 → 반지름·색(많이 접할수록 크고 따뜻하게) ──
  const rScale = d3.scaleSqrt().domain([1, maxDeg]).range([3, 7.5]);
  const warm = t => d3.interpolateYlOrRd(0.15 + 0.85 * t);
  const color = d3.scaleSequential(warm).domain([1, maxDeg]);

  // ── 힘 시뮬레이션(정적) ─────────────────────────
  const sim = d3.forceSimulation(drawNodes)
    .force("link", d3.forceLink(links).id(d => d.id).distance(18).strength(0.55))
    .force("charge", d3.forceManyBody().strength(-24))
    .force("center", d3.forceCenter(W / 2, H / 2))
    .force("x", d3.forceX(W / 2).strength(0.035))   // 끊긴 성분을 화면 안으로 모음
    .force("y", d3.forceY(H / 2).strength(0.035))
    .force("collide", d3.forceCollide().radius(d => rScale(d.deg) + 1.4).strength(0.7))
    .stop();
  for (let i = 0; i < 350; i++) sim.tick();

  // ── 배치 결과를 그래프 영역에 균일 스케일로 맞춤(프레임 보장) ──
  const [x0, x1] = d3.extent(drawNodes, d => d.x);
  const [y0, y1] = d3.extent(drawNodes, d => d.y);
  const s = Math.min((W - 2 * PAD) / (x1 - x0), (GY1 - GY0) / (y1 - y0));
  const tx = (W - s * (x0 + x1)) / 2;
  const ty = (GY0 + GY1 - s * (y0 + y1)) / 2;
  drawNodes.forEach(d => { d.px = d.x * s + tx; d.py = d.y * s + ty; });

  // ── 인접 인덱스(hover·focus 강조용): 노드 → 접한 링크·이웃 ──
  const incident = new Map();
  drawNodes.forEach(n => incident.set(n.id, { links: new Set(), nbrs: new Set() }));
  links.forEach(l => {
    incident.get(l.source.id).links.add(l); incident.get(l.source.id).nbrs.add(l.target.id);
    incident.get(l.target.id).links.add(l); incident.get(l.target.id).nbrs.add(l.source.id);
  });
  const idByName = new Map(drawNodes.map(n => [n.name, n.id]));

  // ── SVG ────────────────────────────────────────
  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", "국가 국경 인접 네트워크")
    .attr("font-family", "Pretendard, sans-serif");

  // 링크(가는 회색 그물)
  const linkSel = svg.append("g").attr("stroke", "#c8c3b7").attr("stroke-opacity", 0.55)
    .selectAll("line").data(links).join("line")
    .attr("stroke-width", 0.7)
    .attr("x1", d => d.source.px).attr("y1", d => d.source.py)
    .attr("x2", d => d.target.px).attr("y2", d => d.target.py)
    .style("transition", "opacity .4s ease");

  // 노드 + hover
  const top5 = drawNodes.slice().sort((a, b) => b.deg - a.deg).slice(0, 5);
  const topSet = new Set(top5.map(d => d.id));
  const nodeStroke = d => topSet.has(d.id) ? d3.color(color(d.deg)).darker(0.9) : "#fffdf8";
  const nodeStrokeW = d => topSet.has(d.id) ? 1.4 : 0.6;
  const nodeSel = svg.append("g")
    .selectAll("circle").data(drawNodes).join("circle")
    .attr("cx", d => d.px).attr("cy", d => d.py)
    .attr("r", d => rScale(d.deg))
    .attr("fill", d => color(d.deg))
    .attr("stroke", nodeStroke)
    .attr("stroke-width", nodeStrokeW)
    .style("cursor", opts.thumb ? null : "pointer")
    .style("transition", "opacity .4s ease")
    .on("mouseenter", function (ev, d) {
      if (!tip) return;
      const it = incident.get(d.id);
      nodeSel.style("opacity", n => (n.id === d.id || it.nbrs.has(n.id)) ? 1 : 0.1);
      linkSel.style("opacity", l => it.links.has(l) ? 1 : 0.05);
      d3.select(this).raise().attr("r", rScale(d.deg) * 1.7)
        .attr("stroke", "#16181d").attr("stroke-width", 1.5);
      tip.show(`<b>${KO[d.name] || d.name}</b>\n맞닿은 국경 ${d.deg}개국`);
    })
    .on("mousemove", ev => tip && tip.move(ev))
    .on("mouseleave", function (ev, d) {
      if (!tip) return;
      d3.select(this).attr("r", rScale(d.deg))
        .attr("stroke", nodeStroke(d)).attr("stroke-width", nodeStrokeW(d));
      tip.hide();
      focus(curFocus);   // 현재 스크롤 스텝 상태로 복귀
    });

  let anno = null;             // 주석 루트(썸네일에서는 만들지 않음)
  let curFocus = "all";

  if (!opts.thumb) {
    anno = svg.append("g").attr("class", "anno-root");
    const mkAnno = id => anno.append("g").attr("data-id", id).style("transition", "opacity .5s ease");

    // ── HUBS: 최고 차수 5개국 라벨 + 러시아·중국 콜아웃 ──
    const hubs = mkAnno("hubs");
    const placed = [];
    top5.slice().sort((a, b) => a.py - b.py).forEach(d => {
      const right = d.px < W * 0.78;
      const off = rScale(d.deg) + 7;
      let ly = d.py + 4;
      placed.forEach(p => { if (p.right === right && Math.abs(ly - p.ly) < 16) ly = p.ly + 16; });
      placed.push({ right, ly });
      const lx = right ? d.px + off : d.px - off;
      const t = hubs.append("text").attr("x", lx).attr("y", ly)
        .attr("text-anchor", right ? "start" : "end")
        .attr("font-size", 14).attr("font-weight", 800).attr("fill", "#16181d")
        .attr("paint-order", "stroke").attr("stroke", "#faf8f3")
        .attr("stroke-width", 3.6).attr("stroke-linejoin", "round");
      t.append("tspan").text(KO[d.name] || d.name);
      t.append("tspan").attr("dx", 5)
        .attr("fill", d3.color(color(d.deg)).darker(0.7)).text(d.deg);
    });
    // 핵심 발견 주석(손글씨 톤 리더로 러시아 지목)
    const rus = top5.find(d => d.name === "Russia") || top5[0];
    const nx = 64, ny = 44;
    hubs.append("path")
      .attr("d", `M ${nx + 6} ${ny + 9} Q ${(nx + rus.px) / 2} ${ny + 46}, ${rus.px} ${rus.py - rScale(rus.deg) - 3}`)
      .attr("fill", "none").attr("stroke", "#9aa0aa")
      .attr("stroke-width", 1).attr("stroke-dasharray", "2 2");
    hubs.append("text").attr("x", nx).attr("y", ny)
      .attr("font-size", 15).attr("font-weight", 700).attr("fill", "#c2410c")
      .attr("paint-order", "stroke").attr("stroke", "#faf8f3")
      .attr("stroke-width", 4).attr("stroke-linejoin", "round")
      .text("가장 많은 국경 — 러시아·중국, 각 14개국");

    // ── AFRICA: 아프리카 클러스터 위에 뜨는 라벨(노드 위치에서 자동 배치) ──
    const africa = mkAnno("africa");
    const afrNodes = drawNodes.filter(n => AFRICA.has(n.name));
    if (afrNodes.length) {
      const acx = d3.mean(afrNodes, n => n.px);
      const acy = Math.max(GY0 + 18, d3.min(afrNodes, n => n.py) - 14);
      const at = africa.append("text").attr("x", acx).attr("y", acy).attr("text-anchor", "middle")
        .attr("font-size", 15).attr("font-weight", 800).attr("fill", "#c2410c")
        .attr("paint-order", "stroke").attr("stroke", "#faf8f3")
        .attr("stroke-width", 4).attr("stroke-linejoin", "round");
      at.append("tspan").text("아프리카 — ");
      at.append("tspan").text(`${afrNodes.length}개국이 촘촘히 얽힌 대륙`);
    }

    // ── ISLANDS: 육지 국경이 없는 21곳 — step 4에서만 격자로 등장 ──
    const isl = mkAnno("islands");
    isl.append("text").attr("x", W / 2).attr("y", 150).attr("text-anchor", "middle")
      .attr("font-size", 17).attr("font-weight", 800).attr("fill", "#3d424b")
      .attr("paint-order", "stroke").attr("stroke", "#faf8f3")
      .attr("stroke-width", 4).attr("stroke-linejoin", "round")
      .text(`육지 국경이 없는 ${islands.length}곳 — 그물 밖에 홀로`);
    const cols = 7, cw = 126, chh = 96;
    const gx0 = W / 2 - (cols * cw) / 2 + cw / 2, gy0 = 214;
    islands.slice().sort((a, b) => d3.ascending(a.name, b.name)).forEach((n, i) => {
      const cx = gx0 + (i % cols) * cw;
      const cy = gy0 + Math.floor(i / cols) * chh;
      isl.append("circle").attr("cx", cx).attr("cy", cy).attr("r", 6.5)
        .attr("fill", "#efe9dc").attr("stroke", "#b8b09c").attr("stroke-width", 1.4);
      isl.append("text").attr("x", cx).attr("y", cy + 22).attr("text-anchor", "middle")
        .attr("font-size", 11.5).attr("fill", "#6b6250")
        .attr("paint-order", "stroke").attr("stroke", "#faf8f3")
        .attr("stroke-width", 3).attr("stroke-linejoin", "round")
        .text(ISLAND_KO[n.name] || n.name);
    });

    // ── 차수 색 범례(항상 표시) ──
    const gw = 184, gh = 9, gx = 46, gy = H - 26;
    const grad = svg.append("defs").append("linearGradient")
      .attr("id", "netdeg").attr("x1", "0").attr("x2", "1");
    d3.range(0, 1.01, 0.1).forEach(k => grad.append("stop")
      .attr("offset", `${k * 100}%`).attr("stop-color", warm(k)));
    const lg = svg.append("g").attr("transform", `translate(${gx},${gy})`);
    lg.append("text").attr("y", -8).attr("font-size", 12).attr("font-weight", 700)
      .attr("fill", "#3d424b").text("이웃 국가 수 (맞닿은 국경 수)");
    lg.append("rect").attr("width", gw).attr("height", gh).attr("rx", 2).attr("fill", "url(#netdeg)");
    lg.append("text").attr("x", 0).attr("y", gh + 15).attr("font-size", 11).attr("fill", "#6b7280").text("1");
    lg.append("text").attr("x", gw).attr("y", gh + 15).attr("text-anchor", "end")
      .attr("font-size", 11).attr("fill", "#6b7280").text(maxDeg);
  }

  // ── 스크롤 스텝 제어 ─────────────────────────
  function paint(nodesOn, linksOn) {
    nodeSel.style("opacity", d => nodesOn.has(d.id) ? 1 : 0.1);
    linkSel.style("opacity", l => linksOn.has(l) ? 1 : 0.05);
  }
  function focus(names) {
    curFocus = names;
    if (!names || names === "all") {
      nodeSel.style("opacity", 1);
      linkSel.style("opacity", 1);
      return;
    }
    const seed = new Set();
    for (const nm of names) { const id = idByName.get(nm); if (id != null) seed.add(id); }
    const nodesOn = new Set(seed), linksOn = new Set();
    links.forEach(l => {
      if (seed.has(l.source.id) || seed.has(l.target.id)) {
        linksOn.add(l); nodesOn.add(l.source.id); nodesOn.add(l.target.id);
      }
    });
    paint(nodesOn, linksOn);
  }
  function annotations(ids) {
    if (!anno) return;
    anno.selectAll("g[data-id]").style("opacity", function () {
      return ids && ids.includes(this.getAttribute("data-id")) ? 1 : 0;
    });
  }
  focus("all"); annotations(["hubs"]);   // 기본 상태: 전체 그물 + 허브 라벨

  if (opts.thumb) svg.selectAll("text").remove();   // 썸네일: 그물+색점만
  return { node: svg.node(), focus, annotations };
}
