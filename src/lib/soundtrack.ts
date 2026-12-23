export const MEME_BACKGROUND_VOLUME = 0.1;

export const SOUNDTRACKS = {
  lofi: { src: "/audio/retrospectiva.m4a", videoStart: 0 },
  christmas: { src: "/audio/retrospectiva-natal.m4a", videoStart: 11.25 },
} as const;

/** O story toca a trilha de Natal em dezembro, pelo relógio de quem está assistindo. */
export function soundtrackFor(date: Date = new Date()) {
  return date.getMonth() === 11 ? SOUNDTRACKS.christmas : SOUNDTRACKS.lofi;
}
