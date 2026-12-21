import type { CSSProperties } from "react";
import { logoPattern } from "@/lib/brand";
import { logoMatrix, pixelMatrix } from "@/lib/cells/glyphs";
import s from "./cells.module.css";

export interface CellsProps {
  /** Linhas × colunas de níveis 0–4; -1 = espaço vazio. */
  matrix: number[][];
  /** Tamanho da célula (qualquer unidade CSS). */
  size: string;
  gap: string;
  /** Acende as células em sequência ao montar. */
  animate?: boolean;
  /** Atraso por célula em ms, a partir da ordem de leitura (coluna, depois linha). */
  stagger?: number;
  /** Ordem de preenchimento para grades em que cada semana é uma linha. */
  fillByRow?: boolean;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

export function Cells({ matrix, size, gap, animate, stagger = 6, fillByRow, className, style, label }: CellsProps) {
  const cols = matrix[0]?.length ?? 0;
  return (
    <div
      className={[s.cells, animate && s.animate, className].filter(Boolean).join(" ")}
      style={{ "--cols": cols, "--size": size, "--gap": gap, ...style } as CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {matrix.flatMap((row, r) =>
        row.map((lv, c) => (
          <i
            key={`${r}-${c}`}
            className={`${s.cell} ${lv < 0 ? s.void : s["l" + lv]}`}
            style={animate ? ({ "--d": (fillByRow ? r * cols + c : c * matrix.length + r) * stagger } as CSSProperties) : undefined}
          />
        )),
      )}
    </div>
  );
}

export function Logo({ size, gap, animate }: { size: string; gap: string; animate?: boolean }) {
  return <Cells matrix={logoMatrix(logoPattern)} size={size} gap={gap} animate={animate} stagger={28} label="recompiled" />;
}

export function PixelNumber({ value, size, gap, animate }: { value: number | string; size: string; gap: string; animate?: boolean }) {
  return <Cells matrix={pixelMatrix(value)} size={size} gap={gap} animate={animate} stagger={9} label={String(value)} />;
}
