// ============================================================
// #20 — 움직이는 버블 (애니메이션 Gapminder, D3)
// 재생/일시정지 + 연도 슬라이더 + hover. 시간이 흐르면 세계가 오른쪽 위로.
// 레퍼런스: Gapminder / Trendalyzer — Hans Rosling (움직이는 버블의 원류)
// ============================================================
import * as d3 from "https://esm.sh/d3@7";
import { tooltip } from "../js/tooltip.js";

const COLOR = { "아시아": "#e8590c", "유럽": "#1c6dd0", "아프리카": "#2f9e44", "아메리카": "#d6336c", "오세아니아": "#7048e8" };

export function renderGapminderAnim(el, data, opts = {}) {
  const W = 920, H = 560, m = { top: 18, right: 20, bottom: 46, left: 54 };
  const years = data.countries[0].values.map(v => v.year);
  const maxPop = d3.max(data.countries, c => d3.max(c.values, v => v.pop));
  const x = d3.scaleLog().domain([200, 90000]).range([m.left, W - m.right]);
  const y = d3.scaleLinear().domain([25, 85]).range([H - m.bottom, m.top]);
  const r = d3.scaleSqrt().domain([0, maxPop]).range([2, 52]);
  const tip = opts.thumb ? null : tooltip();

  const svg = d3.select(el).append("svg").attr("class", "chart")
    .attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", "움직이는 Gapminder 버블");

  // 배경 연도 라벨
  const yearLabel = svg.append("text").attr("x", W - 30).attr("y", H - 70).attr("text-anchor", "end")
    .attr("font-size", 120).attr("font-weight", 800).attr("fill", "#eceff3").attr("font-family", "Pretendard, sans-serif");

  if (!opts.thumb) {
    // 그리드 + 축
    const xt = [200, 1000, 5000, 20000, 80000], yt = [30, 40, 50, 60, 70, 80];
    const grid = svg.append("g");
    grid.selectAll("line.gx").data(xt).join("line").attr("x1", d => x(d)).attr("x2", d => x(d)).attr("y1", m.top).attr("y2", H - m.bottom).attr("stroke", "#eef0f2");
    grid.selectAll("line.gy").data(yt).join("line").attr("x1", m.left).attr("x2", W - m.right).attr("y1", d => y(d)).attr("y2", d => y(d)).attr("stroke", "#eef0f2");
    const ax = svg.append("g");
    ax.selectAll("text.xt").data(xt).join("text").attr("x", d => x(d)).attr("y", H - m.bottom + 18).attr("text-anchor", "middle").attr("font-size", 11).attr("fill", "#6b7280").text(d => d >= 1000 ? `${d / 1000}천` : d);
    ax.selectAll("text.yt").data(yt).join("text").attr("x", m.left - 8).attr("y", d => y(d) + 4).attr("text-anchor", "end").attr("font-size", 11).attr("fill", "#6b7280").text(d => d);
    ax.append("text").attr("x", W - m.right).attr("y", H - 8).attr("text-anchor", "end").attr("font-size", 12.5).attr("font-weight", 700).attr("fill", "#3d424b").text("1인당 GDP (US$, 로그) →");
    ax.append("text").attr("x", 12).attr("y", m.top + 2).attr("font-size", 12.5).attr("font-weight", 700).attr("fill", "#3d424b").text("↑ 기대수명");
  }

  const gB = svg.append("g");
  function draw(year, animate) {
    yearLabel.text(year);
    const rows = data.countries.map(c => {
      const d = c.values.find(v => v.year === year);
      return d ? { name: c.name, region: c.region, ...d } : null;
    }).filter(Boolean).sort((a, b) => b.pop - a.pop);
    const sel = gB.selectAll("circle").data(rows, d => d.name);
    sel.exit().remove();
    const ent = sel.enter().append("circle")
      .attr("cx", d => x(d.gdppc)).attr("cy", d => y(d.life))
      .attr("fill", d => COLOR[d.region] || "#adb5bd").attr("fill-opacity", 0.66)
      .attr("stroke", "white").attr("stroke-width", 0.6).style("cursor", "pointer");
    if (tip) ent.on("mouseenter", function (ev, d) {
      d3.select(this).attr("stroke", "#16181d").attr("stroke-width", 1.6).raise();
      tip.show(`<b>${d.name}</b> · ${d.region}\n${d.year}년\n1인당 GDP $${d.gdppc.toLocaleString()}\n기대수명 ${d.life}세 · 인구 ${(d.pop / 1e6).toFixed(1)}백만`);
    }).on("mousemove", ev => tip.move(ev)).on("mouseleave", function () {
      d3.select(this).attr("stroke", "white").attr("stroke-width", 0.6); tip.hide();
    });
    const merged = ent.merge(sel);
    (animate ? merged.transition().duration(750).ease(d3.easeCubicOut) : merged)
      .attr("cx", d => x(d.gdppc)).attr("cy", d => y(d.life)).attr("r", d => r(d.pop))
      .attr("fill", d => COLOR[d.region] || "#adb5bd");
  }

  if (opts.thumb) { draw(2007, false); return svg.node(); }

  // ── 컨트롤 (재생/슬라이더) ───────────────────
  let yi = 0, timer = null;
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;align-items:center;gap:14px;margin:10px 4px 0;font-family:Pretendard,sans-serif";
  const btn = document.createElement("button");
  btn.style.cssText = "border:none;background:#16181d;color:#fff;width:40px;height:40px;border-radius:50%;font-size:15px;cursor:pointer;flex:none";
  btn.textContent = "▶";
  const slider = document.createElement("input");
  slider.type = "range"; slider.min = 0; slider.max = years.length - 1; slider.value = 0; slider.step = 1;
  slider.style.cssText = "flex:1;accent-color:#1c6dd0;cursor:pointer";
  const ylab = document.createElement("span");
  ylab.style.cssText = "font-weight:800;font-size:16px;color:#16181d;min-width:52px;text-align:right;font-variant-numeric:tabular-nums";
  bar.append(btn, slider, ylab);
  el.appendChild(bar);

  function show(i, animate) { yi = i; slider.value = i; ylab.textContent = years[i]; draw(years[i], animate); }
  function stop() { if (timer) { clearInterval(timer); timer = null; btn.textContent = "▶"; } }
  function play() {
    if (yi >= years.length - 1) show(0, false);
    btn.textContent = "❚❚";
    timer = setInterval(() => {
      if (yi >= years.length - 1) { stop(); return; }
      show(yi + 1, true);
    }, 850);
  }
  btn.onclick = () => timer ? stop() : play();
  slider.oninput = () => { stop(); show(+slider.value, false); };

  show(0, false);
  return { node: svg.node() };
}
