// Melengkapi docx-preview untuk pratinjau surat: grup bentuk, kotak teks, dan gambar mengambang (kop surat
// biasanya berbentuk seperti ini) digambar sendiri sebagai SVG dan diletakkan sesuai posisinya di halaman.
// Hanya untuk tampilan; berkas unduhan tidak lewat sini.

const EMU = 12700; // per pt
const SVG = "http://www.w3.org/2000/svg";
const HTML = "http://www.w3.org/1999/xhtml";
const TIPE_GAMBAR: Record<string, string> = { png: "png", jpg: "jpeg", jpeg: "jpeg", gif: "gif", bmp: "bmp" };

interface Posisi {
  acuan: string;
  rata: string | null;
  geser: number;
}

export interface GambarMengambang {
  svg: SVGSVGElement;
  lebar: number;
  tinggi: number;
  /** null untuk gambar yang sebaris dengan teks. */
  letak: { h: Posisi; v: Posisi; dorongTeks: boolean; belakang: boolean } | null;
}

/** Tabel yang diletakkan bebas (misalnya dua kolom tanda tangan); null untuk tabel biasa. */
export type LetakTabel = { rata: string | null; x: number; y: number; dariHalaman: boolean } | null;

const tandai = (i: number) => `\uE000${i}\uE001`;

/**
 * Word menyimpan batas halaman terakhirnya (lastRenderedPageBreak). Yang jatuh tepat setelah pemisah halaman
 * sungguhan dibuang, supaya pratinjau tidak menambah halaman kosong.
 */
export function rapikanBatasHalaman(xml: string): string {
  let baru = true;
  return xml.replace(/<w:lastRenderedPageBreak\s*\/>|<w:br [^>]*w:type="page"[^>]*>|<\/w:sectPr>|<w:t[ >]|<w:drawing[ >]/g, (m) => {
    if (m.startsWith("<w:last")) {
      if (baru) return "";
      baru = true;
    } else baru = !/^<w:(?:t|drawing)[ >]/.test(m);
    return m;
  });
}

/** Spasi "1,5 baris" di Word dikalikan tinggi huruf (sekitar 1,15 x ukuran font); docx-preview mengalikannya dengan ukuran font saja. */
export function samakanJarakBaris(xml: string): string {
  return xml.replace(/<w:spacing\b[^>]*>/g, (m) =>
    /w:lineRule="(?!auto)/.test(m) ? m : m.replace(/w:line="(\d+)"/, (_, n) => `w:line="${Math.round(Number(n) * 1.15)}"`)
  );
}

/**
 * Urutan gaya di Word: tabel, paragraf, penomoran, lalu karakter. Aturan CSS dari docx-preview membuat gaya tabel
 * menang atas paragraf (tinggi baris dan font tabel jadi salah), jadi kekuatan pemilihnya diatur ulang.
 */
export function urutkanGaya(css: string): string {
  const ulang = (kelas: string, kali: number) => `.${kelas}`.repeat(kali);
  return css
    .replace(/\bp\.(docx_[\w-]+)/g, (_, k) => `p${ulang(k, 6)}`)
    .replace(/\bp\.(docx-num[\w-]+)/g, (_, k) => `p${ulang(k, 8)}`)
    .replace(/\bspan\.(docx_[\w-]+)/g, (_, k) => `span${ulang(k, 10)}`);
}

const anak = (el: Element | null | undefined, ...jalur: string[]): Element | null => {
  let kini: Element | null = el ?? null;
  for (const nama of jalur) kini = [...(kini?.children ?? [])].find((c) => c.localName === nama) ?? null;
  return kini;
};
const cari = (el: Element | Document, nama: string) => [...el.getElementsByTagNameNS("*", nama)];
const atribut = (el: Element | null | undefined, nama: string) =>
  [...(el?.attributes ?? [])].find((a) => a.localName === nama)?.value ?? null;
const angka = (el: Element | null | undefined, nama: string) => Number(atribut(el, nama) ?? 0) || 0;

interface Konteks {
  warna: (el: Element | null) => string | null;
  gambar: (id: string | null) => string | null;
  huruf: string;
  ukuran: number;
}

function buat(nama: string, sifat: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVG, nama);
  for (const [k, v] of Object.entries(sifat)) el.setAttribute(k, String(v));
  return el;
}

/** Geser, skala, dan putaran satu bentuk; untuk grup, koordinat anaknya memakai chOff dan chExt. */
function kerangka(xfrm: Element | null) {
  const off = anak(xfrm, "off");
  const ext = anak(xfrm, "ext");
  const [x, y, w, h] = [angka(off, "x"), angka(off, "y"), angka(ext, "cx"), angka(ext, "cy")].map((n) => n / EMU);
  const putar = angka(xfrm, "rot") / 60000;
  return { x, y, w, h, putar: putar ? `rotate(${putar} ${x + w / 2} ${y + h / 2})` : "" };
}

function garisBentuk(spPr: Element | null, w: number, h: number): SVGElement {
  const jalur = anak(spPr, "custGeom", "pathLst", "path");
  if (jalur) {
    const sx = w / (angka(jalur, "w") || 1);
    const sy = h / (angka(jalur, "h") || 1);
    const kode: Record<string, string> = { moveTo: "M", lnTo: "L", cubicBezTo: "C", quadBezTo: "Q", close: "Z" };
    const d = [...jalur.children]
      .filter((c) => kode[c.localName])
      .map((c) => kode[c.localName] + [...c.children].map((p) => `${angka(p, "x") * sx} ${angka(p, "y") * sy}`).join(" "));
    return buat("path", { d: d.join("") });
  }
  const jenis = atribut(anak(spPr, "prstGeom"), "prst") ?? "rect";
  if (jenis === "ellipse") return buat("ellipse", { cx: w / 2, cy: h / 2, rx: w / 2, ry: h / 2 });
  if (/^(line|straightConnector1)$/.test(jenis)) return buat("line", { x1: 0, y1: 0, x2: w, y2: h });
  return buat("rect", { width: w, height: h });
}

function kotakTeks(isi: Element, bodyPr: Element | null, w: number, h: number, k: Konteks): SVGElement {
  const jarak = (nama: string, bawaan: number) => Number(atribut(bodyPr, nama) ?? bawaan) / EMU;
  const wadah = buat("foreignObject", { width: w, height: h, overflow: "visible" });
  const kotak = document.createElementNS(HTML, "div") as HTMLElement;
  const rata = { ctr: "center", b: "flex-end" }[atribut(bodyPr, "anchor") ?? ""] ?? "flex-start";
  kotak.style.cssText = `box-sizing:border-box;height:100%;display:flex;flex-direction:column;justify-content:${rata};line-height:1.15;color:#000`;
  kotak.style.padding = `${jarak("tIns", 45720)}px ${jarak("rIns", 91440)}px ${jarak("bIns", 45720)}px ${jarak("lIns", 91440)}px`;
  for (const p of [...isi.children].filter((c) => c.localName === "p")) {
    const paragraf = document.createElementNS(HTML, "p") as HTMLElement;
    const jc = atribut(anak(p, "pPr", "jc"), "val") ?? "";
    paragraf.style.cssText = "margin:0;white-space:pre-wrap;min-height:1em";
    paragraf.style.textAlign = { center: "center", right: "right", end: "right", both: "justify" }[jc] ?? "left";
    for (const r of cari(p, "r")) {
      const rPr = anak(r, "rPr");
      const nyala = (nama: string) => !!anak(rPr, nama) && !/^(0|false|none)$/.test(atribut(anak(rPr, nama), "val") ?? "");
      const potong = document.createElementNS(HTML, "span") as HTMLElement;
      potong.style.fontFamily = `"${(atribut(anak(rPr, "rFonts"), "ascii") ?? k.huruf).replace(/"/g, "")}"`;
      // 1 satuan SVG = 1 pt
      potong.style.fontSize = `${angka(anak(rPr, "sz"), "val") / 2 || k.ukuran}px`;
      if (nyala("b")) potong.style.fontWeight = "bold";
      if (nyala("i")) potong.style.fontStyle = "italic";
      if (nyala("u")) potong.style.textDecoration = "underline";
      const warna = atribut(anak(rPr, "color"), "val");
      if (warna && /^[0-9a-f]{6}$/i.test(warna)) potong.style.color = `#${warna}`;
      potong.textContent = [...r.children]
        .map((c) => ({ t: c.textContent ?? "", tab: "\t", br: "\n" })[c.localName] ?? "")
        .join("");
      if (potong.textContent) paragraf.append(potong);
    }
    kotak.append(paragraf);
  }
  wadah.append(kotak);
  return wadah;
}

function gambarBentuk(el: Element, k: Konteks): SVGElement | null {
  if (el.localName === "wgp" || el.localName === "grpSp") {
    const xfrm = anak(el, "grpSpPr", "xfrm");
    const { x, y, w, h, putar } = kerangka(xfrm);
    const chOff = anak(xfrm, "chOff");
    const chExt = anak(xfrm, "chExt");
    const [sx, sy] = [w / (angka(chExt, "cx") / EMU || w || 1), h / (angka(chExt, "cy") / EMU || h || 1)];
    const g = buat("g", {
      transform: `${putar} translate(${x} ${y}) scale(${sx} ${sy}) translate(${-angka(chOff, "x") / EMU} ${-angka(chOff, "y") / EMU})`,
    });
    for (const c of el.children) {
      const isi = gambarBentuk(c, k);
      if (isi) g.append(isi);
    }
    return g;
  }

  const spPr = anak(el, "spPr");
  if (el.localName === "pic") {
    const { x, y, w, h, putar } = kerangka(anak(spPr, "xfrm"));
    const alamat = k.gambar(atribut(anak(el, "blipFill", "blip"), "embed"));
    if (!alamat) return null;
    // bagian gambar yang dipotong di Word (srcRect) disembunyikan lewat viewBox
    const potong = anak(el, "blipFill", "srcRect");
    const [l, t, r, b] = ["l", "t", "r", "b"].map((s) => angka(potong, s) / 100000);
    const bingkai = buat("svg", { x, y, width: w, height: h, viewBox: `${l} ${t} ${1 - l - r} ${1 - t - b}`, preserveAspectRatio: "none" });
    bingkai.append(buat("image", { href: alamat, width: 1, height: 1, preserveAspectRatio: "none" }));
    const g = buat("g", putar ? { transform: putar } : {});
    g.append(bingkai);
    return g;
  }

  if (el.localName === "wsp") {
    const { x, y, w, h, putar } = kerangka(anak(spPr, "xfrm"));
    const g = buat("g", { transform: `${putar} translate(${x} ${y})` });
    const gaya = anak(el, "style");
    const ln = anak(spPr, "ln");
    const acuan = (nama: string) => (angka(anak(gaya, nama), "idx") ? k.warna(anak(gaya, nama)) : null);
    const isi = anak(spPr, "noFill") ? null : (k.warna(anak(spPr, "solidFill")) ?? acuan("fillRef"));
    const garis = anak(ln, "noFill") ? null : (k.warna(anak(ln, "solidFill")) ?? acuan("lnRef"));
    if (isi || garis) {
      const bentuk = garisBentuk(spPr, w, h);
      bentuk.setAttribute("fill", isi ?? "none");
      if (garis) {
        bentuk.setAttribute("stroke", garis);
        bentuk.setAttribute("stroke-width", String((angka(ln, "w") || 9525) / EMU));
      }
      g.append(bentuk);
    }
    const teks = anak(el, "txbx", "txbxContent");
    if (teks) g.append(kotakTeks(teks, anak(el, "bodyPr"), w, h, k));
    return g;
  }
  return null;
}

function bacaPosisi(el: Element | null): Posisi {
  return {
    acuan: atribut(el, "relativeFrom") ?? "column",
    rata: anak(el, "align")?.textContent?.trim() || null,
    geser: Number(anak(el, "posOffset")?.textContent ?? 0) / EMU,
  };
}

/** Mengeluarkan grup dan gambar mengambang dari .docx dan meninggalkan penanda di tempatnya. */
export async function pisahkanGambar(berkas: Blob): Promise<{ berkas: Blob; gambar: GambarMengambang[]; tabel: LetakTabel[] }> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await berkas.arrayBuffer());
  const baca = async (nama: string) => (await zip.file(nama)?.async("string")) ?? "";
  const urai = (xml: string) => new DOMParser().parseFromString(xml || "<kosong/>", "application/xml");
  const gambar: GambarMengambang[] = [];
  let tabel: LetakTabel[] = [];

  const tema = urai(await baca("word/theme/theme1.xml"));
  const warnaTema = (nama: string) => {
    const el = cari(tema, ({ tx1: "dk1", bg1: "lt1", tx2: "dk2", bg2: "lt2" } as Record<string, string>)[nama] ?? nama)[0];
    return atribut(el?.firstElementChild, "lastClr") ?? atribut(el?.firstElementChild, "val");
  };
  const warna = (el: Element | null) => {
    const c = el?.firstElementChild;
    const nilai = c?.localName === "schemeClr" ? warnaTema(atribut(c, "val") ?? "") : c?.localName === "srgbClr" ? atribut(c, "val") : null;
    return nilai && /^[0-9a-f]{6}$/i.test(nilai) ? `#${nilai}` : null;
  };

  const xmlGaya = await baca("word/styles.xml");
  if (xmlGaya) zip.file("word/styles.xml", samakanJarakBaris(xmlGaya));
  const gaya = urai(xmlGaya);
  const gayaBawaan = (jenis: string) => cari(gaya, "style").find((s) => atribut(s, "type") === jenis && atribut(s, "default") === "1");
  const bawaan = [
    anak(gayaBawaan("paragraph"), "rPr"),
    anak(cari(gaya, "docDefaults")[0], "rPrDefault", "rPr"),
  ];
  const huruf = bawaan.map((r) => atribut(anak(r, "rFonts"), "ascii")).find(Boolean) ?? "Calibri";
  const ukuran = (bawaan.map((r) => angka(anak(r, "sz"), "val")).find(Boolean) ?? 22) / 2;

  for (const nama of Object.keys(zip.files).filter((n) => /^word\/(document\d*|header\d+|footer\d+)\.xml$/.test(n))) {
    const xml = samakanJarakBaris(rapikanBatasHalaman(await baca(nama)));
    const dok = urai(xml);
    if (cari(dok, "parsererror").length) continue;

    // docx-preview tidak menerapkan font gaya bawaan pada paragraf dan jarak sel gaya bawaan pada tabel bila
    // nama gayanya tidak ditulis; tuliskan secara eksplisit
    for (const [elemen, sifat, acuan, jenis] of [
      ["p", "pPr", "pStyle", "paragraph"],
      ["tbl", "tblPr", "tblStyle", "table"],
    ]) {
      const id = atribut(gayaBawaan(jenis), "styleId");
      if (!id) continue;
      for (const el of cari(dok, elemen)) {
        const ns = el.namespaceURI;
        let pr = anak(el, sifat);
        if (anak(pr, acuan)) continue;
        if (!pr) el.prepend((pr = dok.createElementNS(ns, `w:${sifat}`)));
        const rujukan = dok.createElementNS(ns, `w:${acuan}`);
        rujukan.setAttributeNS(ns, "w:val", id);
        pr.prepend(rujukan);
      }
    }

    const rels = urai(await baca(nama.replace("word/", "word/_rels/") + ".rels"));
    const media: Record<string, string> = {};
    for (const r of cari(rels, "Relationship")) {
      const target = atribut(r, "Target") ?? "";
      const tipe = TIPE_GAMBAR[target.split(".").pop()?.toLowerCase() ?? ""];
      const isi = tipe && atribut(r, "TargetMode") !== "External" ? zip.file(`word/${target}`.replace(/^word\/\/?(?=word\/)/, "")) : null;
      if (isi) media[atribut(r, "Id") ?? ""] = `data:image/${tipe};base64,${await isi.async("base64")}`;
    }
    const k: Konteks = { warna, huruf, ukuran, gambar: (id) => media[id ?? ""] ?? null };

    for (const gambarWord of cari(dok, "drawing")) {
      // gambar di dalam kotak teks ikut digambar bersama kotaknya
      if (!gambarWord.isConnected || gambarWord.parentElement?.closest("*|txbxContent")) continue;
      const bungkus = gambarWord.firstElementChild;
      const isi = anak(bungkus, "graphic", "graphicData")?.firstElementChild;
      if (!bungkus || !isi) continue;
      const mengambang = bungkus.localName === "anchor";
      const dorongTeks = !!anak(bungkus, "wrapTopAndBottom");
      if (isi.localName === "pic" && !(mengambang && (dorongTeks || anak(bungkus, "wrapNone")))) continue;
      const bentuk = gambarBentuk(isi, k);
      if (!bentuk) continue;

      const ext = anak(bungkus, "extent");
      const [lebar, tinggi] = [angka(ext, "cx") / EMU, angka(ext, "cy") / EMU];
      const svg = buat("svg", { viewBox: `0 0 ${lebar} ${tinggi}`, width: `${lebar}pt`, height: `${tinggi}pt`, overflow: "visible" });
      svg.append(bentuk);
      const penanda = dok.createElementNS(gambarWord.namespaceURI, "w:t");
      penanda.textContent = tandai(gambar.length);
      (gambarWord.closest("*|AlternateContent") ?? gambarWord).replaceWith(penanda);
      gambar.push({
        svg: svg as SVGSVGElement,
        lebar,
        tinggi,
        letak: mengambang
          ? {
              h: bacaPosisi(anak(bungkus, "positionH")),
              v: bacaPosisi(anak(bungkus, "positionV")),
              dorongTeks,
              belakang: atribut(bungkus, "behindDoc") === "1",
            }
          : null,
      });
    }
    if (nama.startsWith("word/document")) {
      tabel = cari(dok, "tbl").map((t) => {
        const el = anak(t, "tblPr", "tblpPr");
        return (
          el && {
            rata: atribut(el, "tblpXSpec"),
            x: angka(el, "tblpX") / 20,
            y: angka(el, "tblpY") / 20,
            dariHalaman: atribut(el, "horzAnchor") === "page",
          }
        );
      });
    }
    zip.file(nama, new XMLSerializer().serializeToString(dok));
  }
  return { berkas: await zip.generateAsync({ type: "blob" }), gambar, tabel };
}

/** Menata tabel bebas: kiri dan kanan berdampingan seperti di Word, tengah menjadi baris sendiri. */
export function letakkanTabel(dok: Document, tabel: LetakTabel[]): void {
  dok.querySelectorAll<HTMLElement>("article table").forEach((el, i) => {
    const t = tabel[i];
    if (!t) return;
    const tepi = t.dariHalaman ? parseFloat(getComputedStyle(el.closest("section") ?? el).paddingLeft) * 0.75 : 0;
    const kanan = t.rata === "right" || t.rata === "outside";
    Object.assign(el.style, { float: t.rata === "center" ? "none" : kanan ? "right" : "left", margin: "0" });
    if (t.rata === "center") el.style.marginInline = "auto";
    else if (!t.rata) el.style.marginLeft = `${Math.max(0, t.x - tepi)}pt`;
    if (t.y > 0) el.style.marginTop = `${t.y}pt`;
  });
}

/** Mengganti penanda dengan gambarnya. Dipanggil saat lembar masih berukuran asli (belum dikecilkan). */
export function letakkanGambar(dok: Document, gambar: GambarMengambang[]): void {
  const PX = 96 / 72;
  const jalan = dok.createTreeWalker(dok.body, NodeFilter.SHOW_TEXT);
  const penanda: Text[] = [];
  while (jalan.nextNode()) if (/\uE000\d+\uE001/.test(jalan.currentNode.nodeValue ?? "")) penanda.push(jalan.currentNode as Text);

  for (const teks of penanda) {
    const g = gambar[Number(teks.nodeValue?.match(/\uE000(\d+)\uE001/)?.[1])];
    const induk = teks.parentElement;
    const lembar = induk?.closest("section");
    if (!g || !induk || !lembar) continue;
    const svg = dok.importNode(g.svg, true);
    if (!g.letak) {
      teks.replaceWith(svg);
      continue;
    }

    const { h, v, dorongTeks, belakang } = g.letak;
    const paragraf = induk.closest("p") ?? induk;
    const gayaLembar = getComputedStyle(lembar);
    const tepi = (s: "Left" | "Right" | "Top") => parseFloat(gayaLembar[`padding${s}`]);
    const asal = lembar.getBoundingClientRect();
    const [w, t] = [g.lebar * PX, g.tinggi * PX];
    teks.remove();

    const wadah = (paragraf.parentElement ?? lembar).getBoundingClientRect();
    const gayaWadah = getComputedStyle(paragraf.parentElement ?? lembar);
    let kiri = tepi("Left");
    let ruang = asal.width - tepi("Left") - tepi("Right");
    if (h.acuan === "page") [kiri, ruang] = [0, asal.width];
    else if (h.acuan !== "margin") {
      kiri = wadah.left - asal.left + parseFloat(gayaWadah.paddingLeft);
      ruang = wadah.width - parseFloat(gayaWadah.paddingLeft) - parseFloat(gayaWadah.paddingRight);
    }
    const x = kiri + (h.rata === "center" ? (ruang - w) / 2 : h.rata === "right" ? ruang - w : h.geser * PX);

    const relatifHalaman = v.acuan === "page" || /margin$/i.test(v.acuan);
    const atas = v.acuan === "page" || v.acuan === "topMargin" ? 0 : relatifHalaman ? tepi("Top") : paragraf.getBoundingClientRect().top - asal.top;
    const y = atas + (v.rata === "center" && relatifHalaman ? (asal.height - 2 * atas - t) / 2 : v.geser * PX);

    Object.assign(svg.style, { position: "absolute", left: `${x}px`, top: `${y}px`, zIndex: belakang ? "0" : "2" });
    lembar.append(svg);

    if (!dorongTeks) continue;
    // teks tidak boleh berada di sisi gambar: kop di atas menggeser seluruh isi, selain itu cukup setelah paragrafnya
    const badan = lembar.querySelector<HTMLElement>(":scope > article");
    if (relatifHalaman && badan && y <= tepi("Top") + 1) {
      badan.style.paddingTop = `${Math.max(parseFloat(badan.style.paddingTop) || 0, y + t - tepi("Top"))}px`;
    } else if (!relatifHalaman) {
      paragraf.style.paddingBottom = `${v.geser * PX + t}px`;
    }
  }
}
