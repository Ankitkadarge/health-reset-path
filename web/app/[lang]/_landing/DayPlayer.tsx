"use client";
// Plays the example day by itself, one moment after another, then stops at the evening report.
// The day works without this (the times are radio buttons); this only moves the choice along and draws the
// progress line under the chosen time (CSS reads data-play: "on" runs it, "held" holds it, "off" hides it).
// It never starts for people who ask for less motion, waits while the day is off screen, while the tab is hidden
// or while a mouse rests on it, and stops for good once the person picks a time or presses Pause.
import { useEffect, useRef, useState } from "react";

type Mode = "playing" | "paused" | "ended";

export function DayPlayer({ stage, play, pause, replay }: { stage: string; play: string; pause: string; replay: string }) {
  const [mode, setMode] = useState<Mode>("playing");
  const press = useRef<() => void>(() => {});

  useEffect(() => {
    const el = document.getElementById(stage);
    if (!el) return;
    const times = Array.from(el.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    if (!times.length) return;
    const last = times.length - 1;
    const less = matchMedia("(prefers-reduced-motion: reduce)");

    let at = Math.max(0, times.findIndex((r) => r.checked));
    let wanted = !less.matches; // the person wants it to play
    let onScreen = false;
    let mouseOver = false;
    let timer = 0;
    let since = 0;
    let left = Number(times[at].dataset.ms) || 6000;

    const sync = () => {
      const run = wanted && at < last && onScreen && !mouseOver && !document.hidden;
      if (run && !timer) {
        since = performance.now();
        timer = window.setTimeout(step, left);
      } else if (!run && timer) {
        clearTimeout(timer);
        timer = 0;
        left = Math.max(0, left - (performance.now() - since));
      }
      el.dataset.play = wanted && at < last ? (run ? "on" : "held") : "off";
      setMode(at >= last ? "ended" : wanted ? "playing" : "paused");
    };
    const go = (i: number) => {
      at = i;
      times[i].checked = true; // no change event: that is only for the person's own choice
      left = Number(times[i].dataset.ms) || 6000;
    };
    function step() {
      timer = 0;
      go(at + 1);
      sync();
    }
    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = 0;
    };

    // Pause, Play, or (at the evening report) Play again from the morning.
    press.current = () => {
      if (at >= last) {
        stop();
        go(0);
        wanted = true;
      } else {
        wanted = !wanted;
      }
      sync();
    };

    // The person picked a time themselves: show that moment and stay there.
    const picked = (e: Event) => {
      const i = times.indexOf(e.target as HTMLInputElement);
      if (i < 0) return;
      stop();
      wanted = false;
      at = i;
      left = Number(times[i].dataset.ms) || 6000;
      sync();
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseOver = true;
      sync();
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseOver = false;
      sync();
    };
    const motion = () => {
      if (less.matches) wanted = false;
      sync();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    el.addEventListener("change", picked);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", sync);
    less.addEventListener("change", motion);
    return () => {
      stop();
      io.disconnect();
      el.removeEventListener("change", picked);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", sync);
      less.removeEventListener("change", motion);
      el.dataset.play = "off";
    };
  }, [stage]);

  const label = mode === "playing" ? pause : mode === "ended" ? replay : play;
  return (
    <button type="button" className="lp-play" data-mode={mode} onClick={() => press.current()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {mode === "playing" ? (
          <path d="M8 5v14M16 5v14" />
        ) : mode === "ended" ? (
          <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
        ) : (
          <path d="M8 5.5v13l10.5-6.5z" />
        )}
      </svg>
      <span>{label}</span>
    </button>
  );
}
