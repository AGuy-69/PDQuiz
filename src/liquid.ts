// Indikator "bintang jatuh" yang dipakai bersama oleh tab, chip, dan pilihan bersegmen.
// Pil melesat ke pilihan baru dengan ekor segitiga melengkung yang memudar ke ujungnya. Lebarnya berubah mengikuti
// pilihan tujuan dengan sedikit pantulan. Ujung ekor tertahan sebentar lalu menyusul lebih lambat, jadi ekor memanjang
// di tengah jalan dan memendek saat pil tiba.
// Semua pegas mulai dari posisi dan kecepatan saat ini, jadi klik beruntun tidak pernah membuat bentuknya melompat.

interface Spring { x: number; v: number; to: number }
interface Tune { k: number; z: number }       // kekakuan dan rasio redaman
interface Box { l: number; r: number; t: number; b: number }
interface Drop { cx: Spring; cy: Spring; w: Spring; h: Spring }
interface Tip { x: Spring; y: Spring }
interface Pt { x: number; y: number }

const HEAD: Tune = { k: 200, z: 0.78 };
const TAIL: Tune = { k: 95, z: 0.8 };
const SIZE: Tune = { k: 420, z: 0.55 };    // lebar dan tinggi menyesuaikan pilihan tujuan, sedikit memantul
const PRESS: Tune = { k: 900, z: 0.42 };
const STICK_MS = 60;          // ujung ekor tertahan di posisi lama setelah pil berangkat
const SUBSTEP = 1 / 240;
const SVG_NS = "http://www.w3.org/2000/svg";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

const spring = (x = 0): Spring => ({ x, v: 0, to: x });
const drop = (g: Box): Drop => ({ cx: spring((g.l + g.r) / 2), cy: spring((g.t + g.b) / 2), w: spring(g.r - g.l), h: spring(g.b - g.t) });
const parts = (d: Drop) => [d.cx, d.cy, d.w, d.h];
let trailIds = 0;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Hambatan bertahap di tepi wadah: makin jauh melewati batas, makin kecil gerakannya (rumus rubber-band iOS).
const rubber = (over: number, dim = 10, c = 0.3) => (over * dim * c) / (dim + c * over);
const contain = (x: number, lo: number, hi: number) => x < lo ? lo - rubber(lo - x) : x > hi ? hi + rubber(x - hi) : x;

function stepSpring(s: Spring, p: Tune, dt: number): void {
  s.v += (-p.k * (s.x - s.to) - 2 * p.z * Math.sqrt(p.k) * s.v) * dt;
  s.x += s.v * dt;
}

const settled = (s: Spring) => Math.abs(s.x - s.to) < 0.05 && Math.abs(s.v) < 0.5;

// Ekor bintang jatuh: segitiga melengkung dari titik ekor ke dua titik singgung lingkaran kepala.
// Sisinya melengkung ke dalam, jadi ekor ramping di ujung dan melebar mulus ke kepala.
function trailPath(tip: Pt, c: Pt, r: number): string {
  const dx = tip.x - c.x, dy = tip.y - c.y, d = Math.hypot(dx, dy);
  if (d <= r + 0.5) return "";
  const a = Math.atan2(dy, dx), spread = Math.acos(r / d);
  const side = (k: 1 | -1) => {
    const t = { x: c.x + r * Math.cos(a + k * spread), y: c.y + r * Math.sin(a + k * spread) };
    // Titik kendali ditarik ke arah sumbu ekor, jadi sisinya cekung dan ekornya melebar ke kepala.
    const mid = { x: tip.x + (t.x - tip.x) * 0.6, y: tip.y + (t.y - tip.y) * 0.6 };
    const along = ((mid.x - tip.x) * -dx + (mid.y - tip.y) * -dy) / (d * d);
    const axis = { x: tip.x - dx * along, y: tip.y - dy * along };
    return { t, q: { x: mid.x + (axis.x - mid.x) * 0.55, y: mid.y + (axis.y - mid.y) * 0.55 } };
  };
  const u = side(1), v = side(-1);
  const f = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  return `M${f(tip)}Q${f(u.q)} ${f(u.t)}L${f(v.t)}Q${f(v.q)} ${f(tip)}Z`;
}

class Liquid {
  private readonly svg: SVGSVGElement;
  private readonly head: SVGRectElement;
  private readonly trail: SVGPathElement;
  private readonly fade: SVGLinearGradientElement;
  private readonly ro: ResizeObserver;
  private drop = drop({ l: 0, r: 0, t: 0, b: 0 });
  private tip: Tip = { x: spring(), y: spring() };
  private press = spring();
  private stickUntil = 0;
  private lo = 0;            // tepi kiri dan kanan semua pilihan, batas gerak
  private hi = 0;
  private target: HTMLElement | null = null;
  private lit: HTMLElement | null = null;   // pilihan yang sudah tertutup, teksnya putih
  private placed = false;
  private raf = 0;
  private last = 0;

  constructor(private readonly box: HTMLElement, private readonly items: string, private readonly radius = Infinity) {
    box.classList.add("lq");
    const el = <K extends keyof SVGElementTagNameMap>(tag: K) => document.createElementNS(SVG_NS, tag);
    this.svg = el("svg");
    this.svg.setAttribute("class", "lq-goo");
    this.svg.setAttribute("aria-hidden", "true");
    // Ekor memudar dari warna penuh di kepala ke transparan di ujungnya.
    const id = `lq-trail-${++trailIds}`;
    this.fade = el("linearGradient");
    this.fade.id = id;
    this.fade.setAttribute("gradientUnits", "userSpaceOnUse");
    const stop = (offset: string, cls: string) => { const s = el("stop"); s.setAttribute("offset", offset); s.setAttribute("class", cls); return s; };
    this.fade.append(stop("0", "lq-tip"), stop("1", "lq-root"));
    const defs = el("defs");
    defs.append(this.fade);
    this.trail = el("path");
    this.trail.setAttribute("fill", `url(#${id})`);
    this.head = el("rect");
    this.svg.append(defs, this.trail, this.head);
    box.prepend(this.svg);
    this.ro = new ResizeObserver(() => { if (!this.raf) this.snap(); });
    this.ro.observe(box);
    box.addEventListener("pointerdown", (e) => {
      if (e.button === 0 && this.target && (e.target as Element).closest(items) === this.target) this.setPress(1);
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(type, () => this.setPress(0));
    // iOS Safari baru menerapkan :active bila ada pendengar touchstart.
    box.addEventListener("touchstart", () => {}, { passive: true });
  }

  moveTo(el: HTMLElement): void {
    const prev = this.target;
    this.target = el;
    if (!this.placed || prev === el) return;
    this.setLit(null);
    if (reduceMotion.matches) return this.snap();
    this.stickUntil = performance.now() + STICK_MS;
    this.start();
  }

  // Posisi tata letak, bukan getBoundingClientRect, supaya skala tombol yang sedang ditekan tidak ikut terukur.
  private rect(el: HTMLElement): Box {
    return { l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, t: el.offsetTop, b: el.offsetTop + el.offsetHeight };
  }

  private aim(now: number): void {
    const g = this.rect(this.target!);
    const all = Array.from(this.box.querySelectorAll<HTMLElement>(this.items), (el) => this.rect(el));
    this.lo = Math.min(...all.map((x) => x.l));
    this.hi = Math.max(...all.map((x) => x.r));
    const cx = (g.l + g.r) / 2, cy = (g.t + g.b) / 2, d = this.drop;
    d.cx.to = cx; d.cy.to = cy; d.w.to = g.r - g.l; d.h.to = g.b - g.t;
    if (now >= this.stickUntil) { this.tip.x.to = cx; this.tip.y.to = cy; }
  }

  private snap(): void {
    if (!this.box.isConnected) { if (this.placed) this.dispose(); return; }
    if (!this.target) return;
    const g = this.rect(this.target);
    this.lo = g.l; this.hi = g.r;
    this.drop = drop(g);
    this.tip = { x: spring((g.l + g.r) / 2), y: spring((g.t + g.b) / 2) };
    this.placed = true;
    this.draw();
  }

  // Teks pilihan berubah putih saat bentuknya benar-benar menutupinya, bukan saat diklik.
  private setLit(el: HTMLElement | null): void {
    if (el === this.lit) return;
    this.lit?.removeAttribute("data-lit");
    el?.setAttribute("data-lit", "");
    this.lit = el;
  }

  private setPress(v: number): void {
    if (this.press.to === v || !this.placed || reduceMotion.matches) return;
    this.press.to = v;
    this.start();
  }

  private start(): void {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private dispose(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
  }

  private frame = (now: number): void => {
    this.raf = 0;
    if (!this.box.isConnected || !this.target?.isConnected) return this.box.isConnected ? this.snap() : this.dispose();
    const dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    this.aim(now);
    const n = Math.max(1, Math.ceil(dt / SUBSTEP));
    const d = this.drop;
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      stepSpring(d.cx, HEAD, h); stepSpring(d.cy, HEAD, h);
      stepSpring(d.w, SIZE, h); stepSpring(d.h, SIZE, h);
      stepSpring(this.tip.x, TAIL, h); stepSpring(this.tip.y, TAIL, h);
      stepSpring(this.press, PRESS, h);
    }
    this.draw();
    const all = [...parts(d), this.tip.x, this.tip.y, this.press];
    if (now < this.stickUntil || all.some((s) => !settled(s))) this.raf = requestAnimationFrame(this.frame);
  };

  private draw(): void {
    const d = this.drop, p = this.press.x;   // p melewati 0 saat dilepas, jadi bentuknya sedikit menggembung lalu kembali
    const h = Math.max(0, d.h.x - p * 5);
    const half = Math.max(h, d.w.x - p * 8) / 2;
    const l = contain(d.cx.x - half, this.lo, this.hi), r = Math.max(l + h, contain(d.cx.x + half, this.lo, this.hi));
    const rx = Math.min(this.radius, h / 2) * (1 - 0.4 * Math.max(0, p));
    const y = d.cy.x - h / 2;
    this.head.setAttribute("x", l.toFixed(2)); this.head.setAttribute("y", y.toFixed(2));
    this.head.setAttribute("width", (r - l).toFixed(2)); this.head.setAttribute("height", h.toFixed(2));
    this.head.setAttribute("rx", rx.toFixed(2));

    // Ekor keluar dari lingkaran ujung kepala yang menghadap ujung ekor.
    const tip = { x: this.tip.x.x, y: this.tip.y.x };
    const c = { x: clamp(tip.x, l + h / 2, r - h / 2), y: d.cy.x };
    this.trail.setAttribute("d", trailPath(tip, c, h / 2));
    this.fade.setAttribute("x1", tip.x.toFixed(2)); this.fade.setAttribute("y1", tip.y.toFixed(2));
    this.fade.setAttribute("x2", c.x.toFixed(2)); this.fade.setAttribute("y2", c.y.toFixed(2));

    const g = this.rect(this.target!);
    const w = g.r - g.l;
    if (Math.abs(d.cx.x - (g.l + g.r) / 2) < w / 2 && (r - l >= w * 0.7 || w <= (g.b - g.t) * 1.4)) this.setLit(this.target);
  }
}
