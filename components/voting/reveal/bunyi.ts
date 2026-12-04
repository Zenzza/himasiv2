/** Bunyi sintetis kecil untuk layar pengumuman, tanpa berkas audio. */
let ac: AudioContext | null = null;

function nada(frek: number, lama: number, jenis: OscillatorType = "square", keras = 0.05) {
  ac ??= new AudioContext();
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = jenis;
  o.frequency.value = frek;
  g.gain.setValueAtTime(keras, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + lama);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + lama);
}

export const BUNYI = {
  tik: () => nada(900, 0.03),
  dentum: () => {
    nada(70, 0.7, "sine", 0.5);
    nada(46, 0.9, "triangle", 0.4);
  },
  degup: () => {
    nada(55, 0.18, "sine", 0.4);
    setTimeout(() => nada(50, 0.2, "sine", 0.3), 190);
  },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => nada(f, 0.45, "triangle", 0.12), i * 130)),
};
