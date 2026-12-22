export function playStoryCue(context: AudioContext, reveal: boolean) {
  if (context.state !== "running") return;

  const duration = reveal ? 0.18 : 0.07;
  const start = context.currentTime;
  const end = start + duration;
  const buffer = context.createBuffer(1, Math.ceil(duration * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1;
  filter.frequency.setValueAtTime(reveal ? 650 : 1100, start);
  if (reveal) filter.frequency.exponentialRampToValueAtTime(1600, end);

  // Ataque curto e pouco volume para o efeito caber por cima da trilha.
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(reveal ? 0.19 : 0.135, start + (reveal ? 0.03 : 0.005));
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  source.connect(filter).connect(gain).connect(context.destination);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  source.start(start);
  return () => source.stop();
}
