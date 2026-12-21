"use client";

import { useEffect, useState } from "react";
import { PixelNumber } from "@/components/ui/Cells";
import { useMotionClock } from "@/components/video/clock";

export const COUNTER_DURATION = 1100;

const counted = (value: number, elapsed: number) => {
  const progress = Math.min(1, Math.max(0, elapsed / COUNTER_DURATION));
  return Math.round(value * (1 - (1 - progress) ** 3));
};

export function CommitCounter({ value }: { value: number }) {
  const clock = useMotionClock();
  const controlled = clock !== null;
  const [shown, setShown] = useState(value);
  const digits = String(value).length;
  const step = `min(${85 / (digits * 6 - 1)}cqw, 7cqw)`;

  useEffect(() => {
    if (controlled) return;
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
  }, [value, controlled]);

  // No vídeo, segue a preferência de movimento como as animações em CSS.
  const display = clock === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? shown : counted(value, clock);

  return (
    <div aria-hidden="true">
      <PixelNumber value={String(display).padStart(digits, "0")} size={`calc(${step} * 0.84)`} gap={`calc(${step} * 0.16)`} />
    </div>
  );
}
