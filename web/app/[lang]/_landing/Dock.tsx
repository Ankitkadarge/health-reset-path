"use client";
// On phones: the main button stays at the bottom of the screen while the visitor reads, and steps aside whenever
// another "Start your programme" button, or the footer, is already on screen. Hidden on larger screens (CSS),
// where the button in the top bar is always there.
import Link from "next/link";
import { useEffect, useState } from "react";

export function Dock({ href, label, watch }: { href: string; label: string; watch: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const els = watch
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const inView = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) inView.set(e.target, e.isIntersecting);
      // Only once the first button has scrolled away above, not before the page has been scrolled at all.
      setShow(![...inView.values()].some(Boolean) && window.scrollY > 120);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [watch]);

  return (
    <div className="lp-dock" data-show={show ? "" : undefined}>
      <Link className="lp-btn" href={href} tabIndex={show ? undefined : -1}>
        {label}
      </Link>
    </div>
  );
}
