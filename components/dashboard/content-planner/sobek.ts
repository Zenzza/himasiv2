import gaya from "./content-planner.module.css";

// Lembar bulan disobek dari kanan ke kiri sepanjang spiral, lalu jatuh. Yang bergerak hanya salinannya,
// di wadah yang isinya tidak dikelola React.

/** Lama sobekan berjalan sampai lembarnya lepas, lalu sampai lembar itu selesai jatuh, dalam milidetik. */
const SOBEK = 760;
const TOTAL = 1400;
const LANGKAH = 16;
const SERPIHAN = 10;

export function arahSobek(dari: string, ke: string): "maju" | "mundur" | null {
  const [a, b] = [dari.slice(0, 7), ke.slice(0, 7)];
  if (a === b) return null;
  return b > a ? "maju" : "mundur";
}

export const gerakDikurangi = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Salinan lembar yang tetap di letak dan ukurannya sekarang. */
export function salinLembar(lembar: HTMLElement): HTMLElement {
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = lembar;
  const salinan = lembar.cloneNode(true) as HTMLElement;
  salinan.style.cssText = `position:absolute;left:${offsetLeft}px;top:${offsetTop}px;width:${offsetWidth}px;height:${offsetHeight}px;isolation:isolate`;
  return salinan;
}

const mulus = (p: number) => p * p * (3 - 2 * p);

const buat = (kelas: string, css = "") => {
  const e = document.createElement("div");
  e.className = kelas;
  e.style.cssText = css;
  return e;
};

/** `lama` disalin sebelum bulan berganti; `lembar` milik React sesudahnya. */
export function sobek(wadah: HTMLElement, lama: HTMLElement, lembar: HTMLElement, arah: "maju" | "mundur") {
  // Klik beruntun: paling banyak dua lembar yang jatuh bersamaan
  while (wadah.children.length > 1) wadah.firstElementChild!.remove();

  const bergerak = arah === "maju" ? lama : salinLembar(lembar);
  const [x, y, w, h] = [bergerak.style.left, bergerak.style.top, bergerak.style.width, bergerak.style.height].map(parseFloat);

  // Panggung menutupi bagian halaman yang terlihat, supaya lembar yang jatuh tidak menambah panjang gulir
  const kalender = lembar.offsetParent!.getBoundingClientRect();
  // clientWidth dan clientHeight tidak menghitung batang gulir
  const layar = lembar.closest("main") ?? document.documentElement;
  const tepiLayar = layar.getBoundingClientRect();
  const kiri = Math.max(tepiLayar.left, 0) - kalender.left;
  const atas = Math.max(tepiLayar.top, 0) - kalender.top;
  const lebar = Math.min(tepiLayar.left + layar.clientWidth, window.innerWidth) - Math.max(tepiLayar.left, 0);
  const tinggi = Math.min(tepiLayar.top + layar.clientHeight, window.innerHeight) - Math.max(tepiLayar.top, 0);
  const panggung = buat(
    gaya.panggung,
    `left:${kiri}px;top:${atas}px;width:${lebar}px;height:${tinggi}px;perspective-origin:${x - kiri + w * 0.45}px ${y - atas + h * 0.25}px`
  );
  const kotak = `left:${x - kiri}px;top:${y - atas}px;width:${w}px;height:${h}px`;

  // Maju: sisa lembar lama yang belum tersobek. Mundur: lembar lama yang makin tertutup, dan di kirinya
  // terlihat lembar asli, jadi tidak perlu salinan ketiga.
  const rata = arah === "maju" ? (lama.cloneNode(true) as HTMLElement) : lama;
  rata.classList.add(gaya.rata);
  rata.style.left = `${parseFloat(lama.style.left) - kiri}px`;
  rata.style.top = `${parseFloat(lama.style.top) - atas}px`;
  bergerak.style.left = bergerak.style.top = "0";
  const bayang = buat(gaya.bayangSobek, kotak);
  const lepas = buat(gaya.lepas, kotak);
  const tepi = buat(gaya.tepiSobek);
  const lengkung = buat(gaya.lengkung);
  tepi.append(bergerak);
  lepas.append(tepi, lengkung);
  panggung.append(rata, bayang, lepas);
  wadah.append(panggung);

  const gerakRata: Keyframe[] = [];
  const gerakBayang: Keyframe[] = [];
  const gerakLepas: Keyframe[] = [];
  const gerakLengkung: Keyframe[] = [];
  for (let i = 0; i <= LANGKAH; i++) {
    const p = i / LANGKAH;
    const maju = mulus(p);
    const ujung = w * (1 - maju);
    const naik = Math.min(1, p * 4);
    const sudut = (6 + 18 * maju) * naik;
    const offset = (p * SOBEK) / TOTAL;
    gerakRata.push({ offset, clipPath: arah === "maju" ? `inset(0 ${w - ujung}px 0 0)` : `inset(0 0 0 ${ujung}px)` });
    gerakLepas.push({
      offset,
      clipPath: `inset(-2px -2px -2px ${ujung}px)`,
      transform: `translate3d(${ujung}px,0,${10 * naik}px) rotateX(0deg) rotateZ(${sudut}deg) rotateY(${-11 * naik}deg) translateX(${-ujung}px)`,
    });
    gerakBayang.push({
      offset,
      opacity: naik,
      transform: `translate(${ujung + 12}px,18px) rotate(${sudut + 1.5}deg) scaleX(${(w - ujung) / w})`,
    });
    gerakLengkung.push({ offset, opacity: naik, transform: `translateX(${ujung}px)` });
  }
  const jatuh = Math.max(tinggi - (y - atas), h);
  gerakLepas[LANGKAH].easing = gerakBayang[LANGKAH].easing = "cubic-bezier(.42,.02,.86,.62)";
  gerakRata.push({ offset: 1, clipPath: gerakRata[LANGKAH].clipPath });
  gerakLepas.push({
    offset: 1,
    clipPath: "inset(-2px -2px -2px 0px)",
    transform: `translate3d(${-w * 0.05}px,${jatuh}px,120px) rotateX(-24deg) rotateZ(66deg) rotateY(-26deg) translateX(0px)`,
  });
  gerakBayang.push({ offset: 1, opacity: 0, transform: `translate(${w * 0.02}px,${jatuh + 60}px) rotate(66deg) scaleX(1)` });
  gerakLengkung.push(
    { offset: 0.75, opacity: 0, transform: "translateX(0)" },
    { offset: 1, opacity: 0, transform: "translateX(0)" }
  );

  const pilihan: KeyframeAnimationOptions = { duration: TOTAL, fill: "both" };
  const animasi = [
    lepas.animate(gerakLepas, pilihan),
    lepas.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], pilihan),
    rata.animate(gerakRata, pilihan),
    bayang.animate(gerakBayang, pilihan),
    lengkung.animate(gerakLengkung, pilihan),
  ];
  // Serpihan kertas gugur tepat ketika ujung sobekan melewatinya
  for (let i = 0; i < SERPIHAN; i++) {
    const letak = 1 - (i + 0.6) / SERPIHAN;
    let p = 0;
    while (1 - mulus(p) > letak) p += 0.02;
    const lahir = (p * SOBEK) / TOTAL;
    const mati = Math.min(1, lahir + 460 / TOTAL);
    const sisi = i % 2 ? 1 : -1;
    const ukuran = 4 + ((i * 7) % 5);
    const serpih = buat(gaya.serpih, `left:${x - kiri + letak * w}px;top:${y - atas}px;width:${ukuran + 3}px;height:${ukuran}px`);
    panggung.append(serpih);
    animasi.push(
      serpih.animate(
        [
          { offset: 0, opacity: 0, transform: "none" },
          { offset: lahir, opacity: 0, transform: "none" },
          { offset: Math.min(1, lahir + 0.01), opacity: 1, transform: "none", easing: "cubic-bezier(.4,0,.9,.7)" },
          { offset: mati, opacity: 0, transform: `translate(${sisi * (14 + i * 3)}px,${90 + ((i * 37) % 80)}px) rotate(${sisi * 260}deg)` },
          { offset: 1, opacity: 0, transform: "none" },
        ],
        pilihan
      )
    );
  }
  if (arah === "mundur")
    animasi.forEach((a) => {
      a.playbackRate = 1.7;
      a.reverse();
    });
  animasi[0].onfinish = () => panggung.remove();
}
