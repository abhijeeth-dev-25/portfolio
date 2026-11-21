import {useEffect, useState} from "react";
import {motion, useMotionValueEvent, useScroll} from "motion/react";

const glyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const mutableCharacter = /[\p{L}\p{N}]/u;

function percentFromProgress(progress) {
  return Math.round(Math.min(1, Math.max(0, progress)) * 100);
}

export function Telemetry() {
  const {scrollYProgress} = useScroll();
  const [percent, setPercent] = useState(() => percentFromProgress(scrollYProgress.get()));

  useMotionValueEvent(scrollYProgress, "change", value => {
    setPercent(percentFromProgress(value));
  });

  return (
    <div className="scroll-telemetry" aria-hidden="true">
      <span className="scroll-telemetry-label">Scroll</span>
      <span className="scroll-telemetry-value">{String(percent).padStart(3, "0")}%</span>
      <span className="scroll-telemetry-track">
        <motion.span className="scroll-telemetry-fill" style={{scaleX:scrollYProgress, originX:0}} />
      </span>
    </div>
  );
}

function nearest(node, selector) {
  const element = node?.nodeType === 1 ? node : node?.parentElement;
  if (element?.closest) return element.closest(selector);
  for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor.matches?.(selector)) return ancestor;
  }
  return null;
}

function decipherTrigger(node) {
  return nearest(node, "[data-decipher-trigger]") ||
    nearest(node, "a,button") ||
    nearest(node, "[data-decipher]");
}

export function useDecipher() {
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const toggle = document.getElementById("motion-toggle");
    const stagePause = document.getElementById("pause");
    const active = new Map();
    let frame = 0;
    const still = () => media.matches || [toggle, stagePause].some(
      control => control?.getAttribute("aria-pressed") === "true",
    );

    function clear(label) {
      label.removeAttribute("data-decipher-frame");
      active.delete(label);
    }

    function paint(time) {
      frame = 0;
      const paused = still();
      for (const [label, animation] of active) {
        const elapsed = Math.max(0, time - animation.started);
        const progress = elapsed / animation.duration;
        if (paused || progress >= 1 || !label.isConnected || label.textContent !== animation.original) {
          clear(label);
          continue;
        }
        const tick = Math.floor(elapsed / 38);
        if (tick === animation.tick) continue;
        animation.tick = tick;
        const cursor = Math.floor(progress * animation.characters.length);
        const text = animation.characters.map((character, index) => {
          if (index < cursor || index >= cursor + 6 || !mutableCharacter.test(character)) return character;
          const glyph = glyphs[(index * 13 + tick * 7) % glyphs.length];
          return character === character.toLowerCase() ? glyph.toLowerCase() : glyph;
        }).join("");
        label.setAttribute("data-decipher-frame", text);
      }
      if (active.size) frame = requestAnimationFrame(paint);
    }

    function start(event) {
      if (still() || event.pointerType === "touch") return;
      const trigger = decipherTrigger(event.target);
      if (!trigger || decipherTrigger(event.relatedTarget) === trigger) return;
      const labels = [...trigger.querySelectorAll("[data-decipher]")];
      if (trigger.matches("[data-decipher]")) labels.unshift(trigger);
      const started = performance.now();
      for (const label of labels) {
        if (active.has(label) || label.children.length || decipherTrigger(label) !== trigger) continue;
        const original = label.textContent;
        if (!mutableCharacter.test(original)) continue;
        active.set(label, {
          characters:Array.from(original),
          duration:Math.min(340, 200 + original.length * 12),
          original,
          started,
          tick:-1,
        });
      }
      if (active.size && !frame) frame = requestAnimationFrame(paint);
    }

    document.addEventListener("pointerover", start, {passive:true});
    document.addEventListener("focusin", start);
    return () => {
      document.removeEventListener("pointerover", start);
      document.removeEventListener("focusin", start);
      cancelAnimationFrame(frame);
      for (const label of active.keys()) clear(label);
    };
  }, []);
}
