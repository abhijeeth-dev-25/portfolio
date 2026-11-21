import {useEffect} from "react";
import {createRoot} from "react-dom/client";
import {createPortal} from "react-dom";
import {animate, MotionConfig, useReducedMotion} from "motion/react";
import {Telemetry, useDecipher} from "./telemetry.jsx";
import {Palette} from "./palette.jsx";

function useMechanicalMotion() {
  const systemReduced = useReducedMotion();
  useEffect(() => {
    const motionToggle = document.querySelector("#motion-toggle");
    const enabled = () => !systemReduced && motionToggle?.getAttribute("aria-pressed") !== "true";
    const targets = [...document.querySelectorAll("[data-mechanical]")];
    const active = new Map();
    const controller = new AbortController();
    const options = {signal:controller.signal};
    for (const target of targets) {
      const fill = event => {
        const end = event.type === "pointerenter" || event.type === "focus" ? 1 : 0;
        active.get(target)?.stop();
        if (!enabled()) {
          target.style.removeProperty("--mechanical-fill");
          return;
        }
        active.set(target, animate(target, {"--mechanical-fill":end}, {
          duration:end ? .23 : .17,
          ease:[.22,.78,.25,1],
        }));
      };
      for (const type of ["pointerenter","pointerleave","focus","blur"])target.addEventListener(type, fill, options);
    }

    const filters = document.querySelector(".archive-filters");
    const list = document.querySelector("#project-list");
    let frame = 0;
    const rows = new Map();
    function reflow(event) {
      if (!enabled() || !event.target.closest("[data-project-filter]") || !list) return;
      for (const animation of rows.values()) animation.stop();
      rows.clear();
      cancelAnimationFrame(frame);
      const bounds = new Map([...list.children].filter(row => !row.hidden).map(row => [row,row.offsetTop]));
      frame = requestAnimationFrame(() => {
        for (const row of list.children) {
          if (row.hidden) continue;
          const old = bounds.get(row);
          if (old === undefined) {
            rows.set(row,animate(row,{opacity:[.55,1]},{duration:.21}));
            continue;
          }
          const offset = old - row.offsetTop;
          if (offset) rows.set(row,animate(row,{translate:[`0 ${offset}px`,"0 0"]},{duration:.27,ease:[.22,.78,.25,1]}));
        }
      });
    }
    filters?.addEventListener("click",reflow,{...options,capture:true});
    function stopAnimations() {
      cancelAnimationFrame(frame);
      for (const animation of [...active.values(),...rows.values()])animation.stop();
      active.clear();
      rows.clear();
      for (const target of targets) target.style.removeProperty("--mechanical-fill");
      for (const row of list?.children ?? []) {
        row.style.removeProperty("translate");
        row.style.removeProperty("opacity");
      }
    }
    motionToggle?.addEventListener("click",()=>{if(!enabled())stopAnimations();}, options);
    return () => {
      controller.abort();
      stopAnimations();
    };
  },[systemReduced]);
}

function NavigationTools() {
  useDecipher();
  useMechanicalMotion();
  return <MotionConfig reducedMotion="user"><Palette/>{createPortal(<Telemetry/>,document.body)}</MotionConfig>;
}
createRoot(document.querySelector("#ferric-commands")).render(<NavigationTools/>);
