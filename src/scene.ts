// Pemandangan pembuka: langit fajar dengan pesawat kertas yang meluncur di rute bertitik-titik.
// Setiap lapis adalah <svg> tersendiri supaya paralaks cukup menggeser lapis itu (transform di compositor),
// tanpa menggambar ulang isinya. Semua lapis memakai viewBox 1600×1000 dan dipotong dari tengah bawah.

interface Layer { el: SVGSVGElement; lag: number; depth: number }   // lag: tertinggal saat digulir; depth: ikut mouse

const SCENE_NS = "http://www.w3.org/2000/svg";

// Acak dengan benih tetap, supaya bintang dan awan selalu di tempat yang sama setiap kali dibuka.
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n1 = (v: number) => v.toFixed(1);

function starsMarkup(rand: () => number): string {
  let out = "";
  for (let i = 0; i < 70; i++) {
    const x = rand() * 1600, y = rand() * rand() * 560;   // lebih rapat di atas
    const r = 0.6 + rand() * 1.3, o = (0.9 - y / 800) * (0.5 + rand() * 0.5);
    const twinkle = i % 9 === 0
      ? `<animate attributeName="opacity" values="${n1(o)};0.1;${n1(o)}" dur="${n1(4 + rand() * 4)}s" begin="${n1(rand() * 5)}s" repeatCount="indefinite"/>`
      : "";
    out += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" opacity="${n1(o)}">${twinkle}</circle>`;
  }
  return out;
}

// Awan kumulus dari gumpalan bulat yang saling menumpuk: lapis bayangan di bawah, lapis terang digeser ke atas.
function cloudMarkup(rand: () => number, base: number, size: number, shade: string, light: string, fill: string): string {
  // Dua baris gumpalan: baris atas membentuk tepi, baris bawah yang lebih besar menutup celahnya.
  const puffs: { x: number; y: number; r: number }[] = [];
  for (const [row, scale] of [[0, 1], [0.75, 1.35]]) {
    for (let x = -260 + rand() * size; x < 1880; x += size * (0.55 + rand() * 0.5) * scale) {
      const r = size * (0.55 + rand() * 0.6) * scale;
      puffs.push({ x, y: base + size * row + r * 0.35 + rand() * size * 0.2, r });
    }
  }
  const circles = (dx: number, dy: number, k: number) =>
    puffs.map((p) => `<circle cx="${n1(p.x + p.r * dx)}" cy="${n1(p.y + p.r * dy)}" r="${n1(p.r * k)}"/>`).join("");
  return `<g fill="${shade}">${circles(0, 0, 1)}</g><g fill="${light}">${circles(-0.06, -0.1, 0.9)}</g>` +
    `<rect x="-300" y="${base + size * 1.6}" width="2200" height="600" fill="${fill}"/>`;
}

// Pesawat kertas menghadap ke kanan (sumbu +x), supaya rotate="auto" mengarahkannya sesuai rute.
const PLANE = `<path d="M0 0L-46-15-31 0Z" fill="#fff"/><path d="M0 0L-31 0-42 13Z" fill="#CFCBF8"/><path d="M0 0L-31 0" stroke="#A9A3EE" stroke-width="1.2"/>`;

interface Route { d: string; dur: number; begin: number; scale: number; dots: number }

// Rute ditandai garis titik-titik; pesawat meluncur di atasnya lalu muncul lagi dari awal rute.
function routesMarkup(routes: Route[]): string {
  return routes.map((r) => `
    <path d="${r.d}" fill="none" stroke="#EEEBFF" stroke-width="${r.dots}" stroke-linecap="round" stroke-dasharray="0 ${r.dots * 4.5}" opacity=".6"/>
    <g opacity="0"><g transform="scale(${r.scale})">${PLANE}</g>
      <animateMotion dur="${r.dur}s" begin="-${r.begin}s" repeatCount="indefinite" rotate="auto" path="${r.d}"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.08;.9;1" dur="${r.dur}s" begin="-${r.begin}s" repeatCount="indefinite"/>
    </g>`).join("");
}

const LAYERS: { lag: number; depth: number; markup: (rand: () => number) => string }[] = [
  { // langit fajar: malam di atas, lavender, emas lembut di bawah awan
    lag: 0.5, depth: 0, markup: () => `
    <defs>
      <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0B1647"/><stop offset=".4" stop-color="#25308C"/>
        <stop offset=".68" stop-color="#6C66CC"/><stop offset=".84" stop-color="#B9B4F5"/><stop offset="1" stop-color="#F6D7A6"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sc-sky)"/>` },
  { lag: 0.45, depth: 0.15, markup: (rand) => `<g fill="#fff">${starsMarkup(rand)}</g>` },
  { // rute jauh: kecil dan pelan
    lag: 0.3, depth: 0.35, markup: () => routesMarkup([
      { d: "M-60 230C180 170 300 270 520 190", dur: 26, begin: 4, scale: 0.55, dots: 2 },
      { d: "M1660 170C1440 220 1340 120 1120 180", dur: 30, begin: 17, scale: 0.55, dots: 2 },
      { d: "M1080 640C940 600 820 680 560 620", dur: 24, begin: 9, scale: 0.5, dots: 2 },
    ]) },
  { // rute dekat, termasuk dua putaran di sisi judul
    lag: 0.15, depth: 0.7, markup: () => routesMarkup([
      { d: "M-80 660C120 610 230 530 270 450C310 370 260 300 205 322C150 344 170 425 245 445C335 470 420 430 470 380", dur: 19, begin: 2, scale: 1, dots: 3 },
      { d: "M1680 600C1500 630 1390 540 1350 460C1310 380 1365 320 1415 345C1465 370 1435 440 1365 450C1270 465 1190 410 1140 350", dur: 22, begin: 11, scale: 0.9, dots: 3 },
      { d: "M330 790C520 720 690 790 820 745S1080 650 1290 720", dur: 17, begin: 8, scale: 0.85, dots: 3 },
    ]) },
  { // awan belakang
    lag: 0.06, depth: 0.95, markup: (rand) => `
    ${cloudMarkup(rand, 850, 60, "#A39DE8", "#DCD8FC", "#C9C5F6")}` },
  { // awan depan, menyatu dengan warna halaman di bawah
    lag: 0, depth: 1.2, markup: (rand) => `
    ${cloudMarkup(rand, 905, 96, "#DCDDF7", "#FFFFFF", "#F5F7FF")}` },
];

const sceneState = { layers: [] as Layer[], active: true, visible: true, raf: 0, mx: 0, my: 0, tx: 0, ty: 0 };
const sceneReduce = matchMedia("(prefers-reduced-motion: reduce)");

function buildScene(host: HTMLElement): void {
  const rand = seeded(2027);
  sceneState.layers = LAYERS.map((spec, i) => {
    const el = document.createElementNS(SCENE_NS, "svg");
    el.setAttribute("viewBox", "0 0 1600 1000");
    el.setAttribute("preserveAspectRatio", "xMidYMax slice");
    el.setAttribute("class", "scene-layer");
    el.style.zIndex = String(i);
    // Markup statis buatan sendiri, bukan masukan pengguna.
    el.innerHTML = spec.markup(rand);
    host.append(el);
    return { el, lag: spec.lag, depth: spec.depth };
  });

  new IntersectionObserver(([e]) => { sceneState.visible = e.isIntersecting; syncScene(); }).observe(host);
  document.addEventListener("visibilitychange", syncScene);
  sceneReduce.addEventListener("change", syncScene);
  addEventListener("scroll", requestScene, { passive: true });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      sceneState.tx = (e.clientX / innerWidth) * 2 - 1;
      sceneState.ty = (e.clientY / innerHeight) * 2 - 1;
      requestScene();
    }, { passive: true });
  }
  syncScene();
}

// Lapis bergerak hanya saat pemandangan terlihat, tab browser aktif, dan pengguna tidak meminta gerak dikurangi.
function sceneRunning(): boolean {
  return sceneState.active && sceneState.visible && document.visibilityState === "visible" && !sceneReduce.matches;
}

function setSceneActive(on: boolean): void {
  sceneState.active = on;
  syncScene();
}

function syncScene(): void {
  const run = sceneRunning();
  for (const l of sceneState.layers) run ? l.el.unpauseAnimations() : l.el.pauseAnimations();
  if (run) requestScene();
}

function requestScene(): void {
  if (!sceneState.raf && sceneRunning()) sceneState.raf = requestAnimationFrame(paintScene);
}

function paintScene(): void {
  sceneState.raf = 0;
  const s = sceneState;
  s.mx += (s.tx - s.mx) * 0.08;
  s.my += (s.ty - s.my) * 0.08;
  const scroll = Math.min(scrollY, innerHeight * 1.2);
  for (const l of s.layers) {
    l.el.style.transform = `translate3d(${n1(-s.mx * l.depth * 28)}px, ${n1(scroll * l.lag - s.my * l.depth * 12)}px, 0)`;
  }
  if (Math.abs(s.tx - s.mx) > 0.002 || Math.abs(s.ty - s.my) > 0.002) requestScene();
}
