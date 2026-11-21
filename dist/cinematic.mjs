const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const stagePause = document.querySelector("#pause");
const motionToggle = document.querySelector("#motion-toggle");
const dialog = document.querySelector("#notes");
const ease = "cubic-bezier(.19,.8,.24,1)";
let localPause = false;

function still() {
  return reduced.matches || localPause || stagePause?.getAttribute("aria-pressed") === "true";
}

const chapters = [...document.querySelectorAll(".masthead nav a[href^='#']")].flatMap(link => {
  const section = document.getElementById(link.getAttribute("href").slice(1));
  return section ? [{link, section}] : [];
});
let scrollFrame = 0;
function paintScroll() {
  scrollFrame = 0;
  const scrollRange = root.scrollHeight - innerHeight;
  const ratio = scrollRange > 0 ? Math.max(0, Math.min(1, scrollY / scrollRange)) : 0;
  const anchor = innerHeight * .42;
  let selected;
  let nearestTop = -Infinity;
  for (const chapter of chapters) {
    const top = chapter.section.getBoundingClientRect().top;
    if (top <= anchor && top > nearestTop) {
      selected = chapter;
      nearestTop = top;
    }
  }
  if (ratio > .995 && chapters.length) selected = chapters.at(-1);
  for (const chapter of chapters) {
    chapter.link.toggleAttribute("data-scroll-current", chapter === selected);
  }
}
function updateScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll);
}
addEventListener("scroll", updateScroll, {passive:true});
addEventListener("resize", updateScroll, {passive:true});
paintScroll();

const activeReveals = new Set();
if ("IntersectionObserver" in window && "animate" in Element.prototype) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      revealObserver.unobserve(target);
      if (still() || (document.activeElement && target.contains(document.activeElement))) continue;
      const direction = target.dataset.reveal;
      const offset = direction === "left" ? "-20px 0" : direction === "right" ? "20px 0" : "0 24px";
      const animation = target.animate([
        {opacity:.44, translate:offset},
        {opacity:1, translate:"0 0"},
      ], {duration:690, easing:ease});
      activeReveals.add(animation);
      const remove = () => activeReveals.delete(animation);
      animation.onfinish = remove;
      animation.oncancel = remove;
    }
  }, {threshold:.12, rootMargin:"0px 0px -5% 0px"});
  for (const block of document.querySelectorAll("[data-reveal]")) revealObserver.observe(block);
}

const cue = document.querySelector("#pointer-cue");
const cueLabel = cue?.querySelector("span");
const pointerQuery = "[data-cue-kind], [data-cue], #scene, .masthead nav a";
const cueDirections = {previous:180, next:0, jump:0, up:180, external:0, inspect:0};
let cueFrame = 0;
let streakTimer = 0;
let lastDragPoint;
let goalX = 0;
let goalY = 0;
let drawX = 0;
let drawY = 0;

function clearStreak() {
  clearTimeout(streakTimer);
  streakTimer = 0;
  if (cue) delete cue.dataset.streak;
}

function hideCue() {
  if (cue) cue.hidden = true;
  if (cueFrame) cancelAnimationFrame(cueFrame);
  cueFrame = 0;
  lastDragPoint = undefined;
  clearStreak();
}

function paintCue() {
  const dx = goalX - drawX;
  const dy = goalY - drawY;
  drawX += Math.abs(dx) < .35 ? dx : dx * .45;
  drawY += Math.abs(dy) < .35 ? dy : dy * .45;
  cue.style.transform = `translate3d(${drawX.toFixed(1)}px,${drawY.toFixed(1)}px,0)`;
  cueFrame = Math.abs(dx) < .35 && Math.abs(dy) < .35 ? 0 : requestAnimationFrame(paintCue);
}

function resolveCue(target, dragging) {
  if (target.id === "scene") {
    return {kind:dragging ? "orbit-drag" : "orbit-idle", label:dragging ? "Orbiting" : "Drag to orbit", angle:0};
  }
  const icon = target.querySelector(".gesture-arrow");
  const href = target.getAttribute("href") || "";
  const kind = target.dataset.cueKind || (
    icon?.classList.contains("arrow-left") ? "previous" :
    icon?.classList.contains("arrow-right") ? "next" :
    icon?.classList.contains("arrow-up") ? "up" :
    icon?.classList.contains("arrow-down") ? "jump" :
    target.matches(".project-row, #project-open, #notebook-case") ? "inspect" :
    /^(https?:|mailto:)/.test(href) ? "external" :
    href.startsWith("#") ? "jump" :
    href || icon?.classList.contains("arrow-diagonal") ? "inspect" : null
  );
  if (!kind) return null;
  const label = target.dataset.cue || target.getAttribute("aria-label") || target.textContent.trim();
  return {kind, label, angle:cueDirections[kind] ?? 0};
}

function trackDrag(event) {
  const current = {x:event.clientX,y:event.clientY,time:event.timeStamp};
  if (lastDragPoint) {
    const dx = current.x - lastDragPoint.x;
    const dy = current.y - lastDragPoint.y;
    const elapsed = Math.max(8,current.time - lastDragPoint.time);
    if (Math.hypot(dx,dy) >= 5 && Math.hypot(dx,dy) / elapsed > .28) {
      clearStreak();
      cue.dataset.streak = "true";
      cue.style.setProperty("--streak-tilt", Math.max(-22,Math.min(22,dy * 1.2)) + "deg");
      streakTimer = setTimeout(clearStreak,120);
    }
  }
  lastDragPoint = current;
}

function updateCue(event) {
  if (!cueLabel || event.pointerType !== "mouse" || still() || dialog?.open) {
    hideCue();
    return;
  }
  const target = event.target.closest?.(pointerQuery);
  const dragging = target?.id === "scene" && Boolean(event.buttons & 1);
  const model = target && resolveCue(target,dragging);
  if (!model?.label) {
    hideCue();
    return;
  }
  if (dragging) trackDrag(event);
  else {
    lastDragPoint = undefined;
    if (streakTimer) clearStreak();
  }
  if (cueLabel.textContent !== model.label) cueLabel.textContent = model.label;
  const modeChanged = cue.dataset.kind !== model.kind;
  cue.dataset.kind = model.kind;
  cue.style.setProperty("--cue-angle", model.angle + "deg");
  const show = cue.hidden;
  cue.hidden = false;

  const width = cue.offsetWidth;
  const height = cue.offsetHeight;
  const left = event.clientX + width + 24 > innerWidth;
  const above = event.clientY + height + 24 > innerHeight;
  const sideChanged = cue.dataset.left !== String(left);
  cue.dataset.left = String(left);
  const gutter = dragging ? 17 : 7;
  goalX = Math.max(gutter,Math.min(innerWidth - width - gutter,left ? event.clientX - width - 16 : event.clientX + 16));
  goalY = Math.max(7,Math.min(innerHeight - height - 7,above ? event.clientY - height - 15 : event.clientY + 15));
  if (show || sideChanged || modeChanged) {
    if (cueFrame) cancelAnimationFrame(cueFrame);
    drawX = goalX;
    drawY = goalY;
    paintCue();
  } else if (!cueFrame) cueFrame = requestAnimationFrame(paintCue);
}

document.addEventListener("pointermove",updateCue,{passive:true});
document.addEventListener("pointerdown",event => {
  if (event.target.id === "scene") updateCue(event);
},{passive:true});
document.addEventListener("pointerup",event => {
  if (cue?.dataset.kind === "orbit-drag") updateCue(event);
},{passive:true});
document.addEventListener("pointercancel",hideCue);
document.addEventListener("pointerleave",hideCue);
document.addEventListener("focusin",hideCue);
document.addEventListener("scroll",hideCue,{passive:true});
addEventListener("blur",hideCue);
dialog?.addEventListener("close",hideCue);

function syncMotion() {
  const paused = still();
  if (motionToggle) {
    motionToggle.setAttribute("aria-pressed", String(paused));
    motionToggle.disabled = reduced.matches;
    motionToggle.textContent = paused ? "Motion off" : "Motion on";
  }
  if (paused) {
    root.removeAttribute("data-cinematic");
    for (const animation of activeReveals) animation.cancel();
    hideCue();
  }
}

motionToggle?.addEventListener("click", () => {
  if (stagePause && !stagePause.disabled) stagePause.click();
  else localPause = !localPause;
  syncMotion();
});
stagePause?.addEventListener("click", () => queueMicrotask(syncMotion));
reduced.addEventListener("change", syncMotion);
syncMotion();
if (!still()) root.dataset.cinematic = "enter";
