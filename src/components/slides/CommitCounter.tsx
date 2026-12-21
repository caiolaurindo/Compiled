"use client";

import { useEffect, useState } from "react";
import { PixelNumber } from "@/components/ui/Cells";

export function CommitCounter({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const digits = String(value).length;
  const step = `min(${85 / (digits * 6 - 1)}cqw, 7cqw)`;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const start = performance.now();
    let frame = 0;
    const render = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 1100));
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(render);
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
  }, [value]);

  return (
    <div aria-hidden="true">
      <PixelNumber value={String(shown).padStart(digits, "0")} size={`calc(${step} * 0.84)`} gap={`calc(${step} * 0.16)`} />
    </div>
  );
}
