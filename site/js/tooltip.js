// 공용 hover 툴팁 — 모든 작품이 재사용
let el;
export function tooltip() {
  if (!el) { el = document.createElement("div"); el.className = "viz-tip"; document.body.appendChild(el); }
  return {
    show(html) { el.innerHTML = html; el.style.opacity = "1"; },
    move(ev) { el.style.left = (ev.clientX + 14) + "px"; el.style.top = (ev.clientY + 14) + "px"; },
    hide() { el.style.opacity = "0"; },
  };
}
