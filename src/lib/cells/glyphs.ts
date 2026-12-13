/** Algarismos 5×7 desenhados com as células do grid. "1" = acesa. */
export const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
};

/**
 * Matriz de níveis (linhas × colunas) para um número.
 * As células acesas vão do verde médio ao mais forte, da esquerda para a direita,
 * como o símbolo da marca. As apagadas ficam no nível 0.
 */
export function pixelMatrix(value: number | string): number[][] {
  const digits = String(value).replace(/\D/g, "").split("");
  const cols: ([string, number] | null)[] = [];
  digits.forEach((d, i) => {
    if (i) cols.push(null);
    for (let c = 0; c < 5; c++) cols.push([d, c]);
  });
  const total = cols.length;
  return Array.from({ length: 7 }, (_, r) =>
    cols.map((col, c) => {
      if (!col || GLYPHS[col[0]][r][col[1]] !== "1") return 0;
      const t = (c + (6 - r) * 0.35) / (total + 2);
      return t < 0.16 ? 2 : t < 0.42 ? 3 : 4;
    }),
  );
}

/** O C do símbolo (src/lib/brand.ts), como matriz de níveis; -1 = vazio. */
export function logoMatrix(pattern: readonly string[]): number[][] {
  return pattern.map(row => row.split("").map(ch => (ch === "." ? -1 : Number(ch))));
}
