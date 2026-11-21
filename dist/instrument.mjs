const name = document.querySelector("#intro-name");
const familyName = name?.querySelector(":scope > span:nth-child(2) > span");

if (familyName) {
  const dimension = document.createElement("span");
  dimension.className = "instrument-dimension";
  dimension.setAttribute("aria-hidden", "true");
  name.after(dimension);

  function measureName() {
    const width = familyName.offsetWidth;
    dimension.textContent = `NAME LINE ${width} PX`;
    dimension.style.setProperty("--name-line", `${width}px`);
  }

  measureName();
  if ("ResizeObserver" in window) {
    new ResizeObserver(measureName).observe(familyName);
  } else {
    window.addEventListener("resize", measureName);
    document.fonts?.ready.then(measureName);
  }
}

const portrait = document.querySelector(".feature-hero .hero-portrait");
if (portrait && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    portrait.toggleAttribute("data-instrument-offscreen", !entry.isIntersecting);
  }).observe(portrait);
}
