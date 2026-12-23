"use client";

import { useEffect, useState } from "react";
import { PixelNumber } from "@/components/ui/Cells";

const COUNTER_DURATION = 1100;

const counted = (value: number, elapsed: number) => {
  const progress = Math.min(1, Math.max(0, elapsed / COUNTER_DURATION));
  return Math.round(value * (1 - (1 - progress) ** 3));
};

export function CommitCounter({ value, still = false }: { value: number; still?: boolean }) {
  const [shown, setShown] = useState(value);
  const digits = String(value).length;
  const step = `min(${85 / (digits * 6 - 1)}cqw, 7cqw)`;

  useEffect(() => {
    if (still) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const start = performance.now();
    let frame = 0;
    const render = (now: number) => {
      setShown(counted(value, now - start));
      if (now - start < COUNTER_DURATION) frame = requestAnimationFrame(render);
    };
    const finish = () => {
      if (!reduced.matches) return;
      cancelAnimationFrame(frame);
      setShown(value);
    };
    frame = requestAnimationFrame(render);
    reduced.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", finish);
    };
  }, [value, still]);

  return (
    <div aria-hidden="true">
      <PixelNumber value={String(still ? value : shown).padStart(digits, "0")} size={`calc(${step} * 0.84)`} gap={`calc(${step} * 0.16)`} />
    </div>
  );
}
