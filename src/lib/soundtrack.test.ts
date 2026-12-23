import { expect, it } from "vitest";
import { soundtrackFor, SOUNDTRACKS } from "./soundtrack";

it("toca a trilha de Natal só em dezembro", () => {
  expect(soundtrackFor(new Date(2026, 11, 1))).toBe(SOUNDTRACKS.christmas);
  expect(soundtrackFor(new Date(2026, 11, 31, 23, 59))).toBe(SOUNDTRACKS.christmas);
  expect(soundtrackFor(new Date(2026, 10, 30, 23, 59))).toBe(SOUNDTRACKS.lofi);
  expect(soundtrackFor(new Date(2027, 0, 1))).toBe(SOUNDTRACKS.lofi);
});
