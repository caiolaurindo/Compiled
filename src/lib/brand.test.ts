import { describe, expect, it } from "vitest";
import { colors, paletteIds, palettes, paletteStyle, parsePalette } from "./brand";

function luminance(hex: string) {
  const [red, green, blue] = [1, 3, 5].map(index => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe("paletas da retrospectiva", () => {
  it.each([undefined, null, "", "roxo", "constructor", "__proto__"])("usa verde para %s", value => {
    expect(parsePalette(value)).toBe("green");
  });

  it.each(paletteIds)("aceita %s e compartilha os níveis com o CSS", id => {
    expect(parsePalette(id)).toBe(id);
    const { levels } = palettes[id];
    const style = paletteStyle(id);
    expect(levels[0]).toBe(colors.surface);
    expect([style["--level-0"], style["--level-1"], style["--level-2"], style["--level-3"], style["--level-4"]]).toEqual(levels);
  });

  it.each(paletteIds)("mantém o texto da prévia e do botão legível em %s", id => {
    const { levels, onAccent } = palettes[id];
    expect(contrast(levels[4], colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onAccent, levels[4])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onAccent, levels[3])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(paletteIds)("mantém o contraste do texto nos stories em %s", id => {
    const { levels, onAccentMuted, onDeepMuted } = palettes[id];
    expect(contrast(onAccentMuted, levels[3])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onAccentMuted, levels[4])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.text, levels[1])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onDeepMuted, levels[1])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(levels[4], levels[1])).toBeGreaterThanOrEqual(4.5);
  });
});
