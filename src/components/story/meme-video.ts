import { MEME_BACKGROUND_VOLUME, soundtrackFor } from "@/lib/soundtrack";

const FPS = 30;
const SAMPLE_RATE = 48_000;

async function decodeAudio(context: OfflineAudioContext, src: string, signal: AbortSignal) {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`Áudio indisponível: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

async function mixMemeAudio(src: string, seconds: number, signal: AbortSignal) {
  const track = soundtrackFor();
  const context = new OfflineAudioContext(2, Math.round(seconds * SAMPLE_RATE), SAMPLE_RATE);
  const [clip, music] = await Promise.all([
    decodeAudio(context, src, signal),
    decodeAudio(context, track.src, signal).catch(() => null),
  ]);
  signal.throwIfAborted();

  const meme = context.createBufferSource();
  meme.buffer = clip;
  meme.connect(context.destination);
  meme.start();

  if (music) {
    const background = context.createBufferSource();
    background.buffer = music;
    background.loop = true;
    const volume = context.createGain();
    volume.gain.value = MEME_BACKGROUND_VOLUME;
    volume.gain.setValueAtTime(MEME_BACKGROUND_VOLUME, Math.max(0, seconds - 1.2));
    volume.gain.linearRampToValueAtTime(0, seconds);
    background.connect(volume).connect(context.destination);
    background.start(0, track.videoStart % music.duration);
  }

  return context.startRendering();
}

export async function encodeMemeVideo(canvas: HTMLCanvasElement, src: string, duration: number, signal: AbortSignal) {
  const frames = Math.max(1, Math.round(duration * FPS / 1000));
  const [mb, audio] = await Promise.all([
    import("mediabunny"),
    mixMemeAudio(src, frames / FPS, signal),
  ]);
  signal.throwIfAborted();
  const [videoCodec, audioCodec] = await Promise.all([
    mb.getFirstEncodableVideoCodec(["avc", "hevc", "vp9", "av1"], {
      width: canvas.width, height: canvas.height, frameRate: FPS,
    }),
    mb.getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: audio.numberOfChannels, sampleRate: audio.sampleRate }),
  ]);
  signal.throwIfAborted();
  if (!videoCodec || !audioCodec) throw new Error("Vídeo com áudio indisponível.");

  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const video = new mb.CanvasSource(canvas, { codec: videoCodec, quality: new mb.Quality("high") });
  const sound = new mb.AudioBufferSource({ codec: audioCodec, quality: new mb.Quality("high") });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(sound);

  try {
    await output.start();
    for (let frame = 0; frame < frames; frame++) {
      signal.throwIfAborted();
      await video.add(frame / FPS, 1 / FPS);
    }
    await sound.add(audio);
    signal.throwIfAborted();
    await output.finalize();
    if (!target.buffer?.byteLength) throw new Error("O vídeo ficou vazio.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    if (output.state !== "finalized" && output.state !== "canceled") await output.cancel().catch(() => {});
  }
}
