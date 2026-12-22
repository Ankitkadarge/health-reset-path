"use client";
// On computers, the phone in the example day leans a little toward the mouse, and the cards beside it drift the other
// way, so the stage feels like an object on a desk. It only sets two numbers on the stage (--tx and --ty, from -1 to 1);
// landing.css turns them into the tilt, at most a few degrees. Nothing happens on touch screens, or for people who ask
// for less motion.
import { useEffect } from "react";

export function PhoneTilt({ stage }: { stage: string }) {
  useEffect(() => {
    const el = document.getElementById(stage);
    if (!el) return;
    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    const less = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--tx", x.toFixed(3));
      el.style.setProperty("--ty", y.toFixed(3));
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !mouse.matches || less.matches) return;
      const r = el.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      later();
    };
    const leave = () => {
      x = 0;
      y = 0;
      later();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [stage]);
  return null;
}
