declare function renderMathInElement(el: HTMLElement, options: object): void;

type Kid = Node | string | null | false;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v as EventListener);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, String(v));
  }
  el.append(...(kids.filter((k) => k !== null && k !== false) as (Node | string)[]));
  return el;
}

// Ilustrasi statis buatan sendiri (bukan masukan pengguna), disisipkan sebagai SVG.
function art(cls: string, svg: string): HTMLElement {
  const el = h("div", { class: cls, "aria-hidden": "true" });
  el.innerHTML = svg;
  return el;
}

type View = "setup" | "loading" | "quiz" | "result";

const S = {
  subject: SUBJECTS[0],
  group: "all",
  topics: new Set<string>(),
  level: "campuran" as Level,
  count: 40,
  view: "setup" as View,
  quiz: null as Quiz | null,
  picks: [] as (number | null)[],
  error: "",
  editKey: false,
  abort: null as AbortController | null,
};

const main = document.getElementById("main")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const EASE_OUT = "cubic-bezier(.23, 1, .32, 1)";
let updateBar: () => void = () => {};
let cleanup: () => void = () => {};

const curGroup = (): Group => groupsOf(S.subject).find((g) => g.id === S.group)!;
const levelLabel = (): string => LEVELS.find((l) => l.id === S.level)!.label;

function selectGroup(id: string): void {
  S.group = id;
  S.topics = new Set(curGroup().topics);
  S.count = id === "all" || S.subject.simCount ? S.subject.simCount ?? 40 : 10;
}

function render(): void {
  const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.k;
  cleanup();
  cleanup = () => {};
  document.body.dataset.view = S.view;
  setSceneActive(S.view === "setup");
  const view = { setup: setupView, loading: loadingView, quiz: quizView, result: resultView }[S.view];
  main.replaceChildren(view());
  if (S.view === "quiz" || S.view === "result") typeset(main);
  if (focusKey) main.querySelector<HTMLElement>(`[data-k="${focusKey}"]`)?.focus();
}

// Mengubah LaTeX di antara $...$ dan $$...$$ menjadi rumus (KaTeX, dari vendor/katex).
// Pecahan selalu berukuran penuh (\dfrac) karena pecahan sebaris terlalu kecil untuk dibaca di opsi.
// Rumus yang tidak valid tetap tampil sebagai teks aslinya, berwarna merah, tanpa menghentikan halaman.
function typeset(el: HTMLElement): void {
  renderMathInElement(el, {
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
    macros: { "\\frac": "\\dfrac" },
    throwOnError: false,
  });
}

function scrollToSetup(smooth: boolean): void {
  scrollTo({ top: main.offsetTop, behavior: smooth && !reduced.matches ? "smooth" : "instant" });
}

function go(view: View): void {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  S.view = view;
  render();
  if (view === "setup") scrollToSetup(false);
  else scrollTo(0, 0);
}

// Muncul dengan bergeser searah perubahan pilihan (dir −1 dari kanan ke kiri, 1 sebaliknya).
function slideIn(el: Element, dir: number, delay = 0): void {
  const from = reduced.matches ? "none" : `translateX(${dir * 16}px)`;
  el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }],
    { duration: reduced.matches ? 150 : 260, delay, easing: EASE_OUT, fill: "backwards" });
}

/* ---------- setup ---------- */

function keyForm(): HTMLElement {
  const input = h("input", { type: "password", placeholder: "gsk_…", autocomplete: "off", "aria-label": "Groq API key", "data-k": "key" });
  const save = () => {
    const v = input.value.trim();
    if (!v) { input.focus(); return; }
    localStorage.setItem(KEY_STORE, v);
    S.editKey = false;
    S.error = "";
    render();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
  return h("div", { class: "keyform" },
    h("h3", {}, "Hubungkan Groq"),
    h("p", { class: "fine" }, "Tempel API key dari console.groq.com. Key hanya disimpan di browser ini."),
    h("div", { class: "keyrow" }, input, h("button", { type: "button", class: "btn secondary", onclick: save }, icon("key"), "Simpan")),
  );
}

interface Segmented<T> { field: HTMLElement; set: (v: T) => void }

function segmented<T extends string | number>(name: string, legend: string, items: { value: T; label: string }[], on: (v: T) => void, hint?: HTMLElement): Segmented<T> {
  const labels = items.map((it) =>
    h("label", { class: "seg-item" }, h("input", { type: "radio", name, onchange: () => on(it.value) }), h("span", {}, it.label)));
  const seg = h("div", { class: "seg" }, ...labels);
  const fx = new Liquid(seg, ".seg-item", 10);
  const set = (v: T) => items.forEach((it, i) => {
    const input = labels[i].querySelector("input")!;
    input.checked = it.value === v;
    if (input.checked) fx.moveTo(labels[i]);
  });
  return { field: h("fieldset", { class: "field" }, h("legend", {}, legend), seg, hint ?? null), set };
}

// Tampilan pengaturan dibuat sekali lalu diperbarui di tempat, supaya indikator bisa bergerak tanpa terputus.
function setupView(): HTMLElement {
  const needKey = !getKey() || S.editKey;

  const tabBtns = SUBJECTS.map((s) =>
    h("button", { type: "button", class: "tab", "data-s": s.id, "data-k": "s:" + s.id, "aria-label": s.short ? s.label : null, onclick: () => pickSubject(s) },
      icon(s.icon), h("span", { class: "tab-label" }, h("span", { class: "full" }, s.label), s.short ? h("span", { class: "short" }, s.short) : null)));
  const tabs = h("nav", { class: "tabs", "aria-label": "Mata pelajaran" }, ...tabBtns);
  const tabsFx = new Liquid(tabs, ".tab");

  const destIcon = h("span", { class: "dest-icon" });
  const destName = h("h2", {});
  const dest = h("div", { class: "dest" }, destIcon, h("div", {}, destName, h("p", { class: "muted" }, "Pilih submateri, lalu tandai topik yang mau kamu latih.")));

  const subs = h("nav", { class: "subtabs", "aria-label": "Submateri" });
  const subsFx = new Liquid(subs, ".chip");

  const picked = h("span", { class: "muted" });
  const tiles = h("ul", { class: "tiles" });
  const topics = h("section", { class: "topics", "aria-labelledby": "topics-h" },
    h("div", { class: "topics-head" },
      h("h3", { id: "topics-h" }, "Topik"),
      picked,
      h("span", { class: "spacer" }),
      h("span", { class: "topics-actions" },
        h("button", { type: "button", class: "link", "data-k": "all", onclick: () => setTopics(curGroup().topics) }, "Pilih semua"),
        h("button", { type: "button", class: "link", "data-k": "none", onclick: () => setTopics([]) }, "Kosongkan")),
    ),
    tiles,
  );

  const levelHint = h("p", { class: "hint" });
  const level = segmented("level", "Tingkat kesulitan", LEVELS.map((l) => ({ value: l.id, label: l.label })), (v) => { S.level = v; sync(); }, levelHint);
  const count = segmented("count", "Jumlah soal", COUNTS.map((c) => ({ value: c, label: String(c) })), (v) => { S.count = v; sync(); });

  const sumMain = h("p", { class: "sum-main" });
  const sumSub = h("p", { class: "sum-sub" });
  const goBtn = h("button", { type: "button", class: "btn primary block", "data-k": "go", onclick: generate }, icon("plane"), "Buat soal");
  const keyLink = CONFIG.GROQ_API_KEY ? null : h("button", { type: "button", class: "link", onclick: () => { S.editKey = true; render(); } }, "Ganti API key");
  const panel = h("aside", { class: "preflight", "aria-label": "Pengaturan soal" },
    h("h2", {}, "Pengaturan soal"),
    level.field, count.field,
    h("div", { class: "summary", "aria-live": "polite" }, sumMain, sumSub),
    S.error ? h("p", { class: "alert", role: "alert" }, icon("warn"), h("span", {}, S.error)) : null,
    needKey ? keyForm() : goBtn,
    h("p", { class: "fine" }, "Benar +3, salah −1, kosong 0. Kosongkan soal yang kamu ragukan."),
    h("p", { class: "fine" }, "Berdasarkan kisi-kisi resmi. Soal dibuat AI, bukan soal asli tes. ", needKey ? null : keyLink),
  );

  // Di layar sempit panel ada di bawah topik, jadi tombolnya ikut tampil di bilah bawah selama panel belum terlihat.
  const barMain = h("span", { class: "launch-main" });
  const barBtn = h("button", { type: "button", class: "btn primary", onclick: () => (needKey ? panel.scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth" }) : generate()) },
    icon("plane"), needKey ? "Hubungkan Groq" : "Buat soal");
  const launch = h("div", { class: "launchbar", inert: true }, barMain, barBtn);

  const root = h("div", { class: "setup" },
    tabs,
    h("div", { class: "board wrap" },
      h("div", { class: "plan" }, dest, subs, topics),
      panel,
    ),
    launch,
  );

  const seen = new Map<Element, boolean>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) seen.set(e.target, e.isIntersecting);
    const show = seen.get(topics) === true && seen.get(panel) !== true;
    launch.classList.toggle("is-shown", show);
    launch.inert = !show;
  });
  io.observe(topics);
  io.observe(panel);
  cleanup = () => io.disconnect();

  function pickSubject(s: Subject): void {
    if (s === S.subject) return;
    const dir = Math.sign(SUBJECTS.indexOf(s) - SUBJECTS.indexOf(S.subject));
    S.subject = s;
    selectGroup("all");
    drawGroups(dir);
  }

  function pickGroup(id: string): void {
    if (id === S.group) return;
    const ids = groupsOf(S.subject).map((g) => g.id);
    const dir = Math.sign(ids.indexOf(id) - ids.indexOf(S.group));
    selectGroup(id);
    drawTopics(dir);
  }

  function drawGroups(dir: number): void {
    destIcon.replaceChildren(icon(S.subject.icon));
    destName.textContent = S.subject.label;
    subs.querySelectorAll(".chip").forEach((c) => c.remove());
    subs.append(...groupsOf(S.subject).map((g) =>
      h("button", { type: "button", class: "chip", "data-g": g.id, "data-k": "g:" + g.id, onclick: () => pickGroup(g.id) }, h("span", {}, g.label))));
    if (dir) slideIn(dest, dir);
    drawTopics(dir);
  }

  function drawTopics(dir: number): void {
    tiles.replaceChildren(...curGroup().topics.map((t) => {
      const input = h("input", { type: "checkbox", class: "sr", "data-k": "t:" + t, "data-t": t });
      const tile = h("label", { class: "tile" }, input, h("span", { class: "tick" }, icon("tick")), h("span", { class: "tile-text" }, t));
      input.addEventListener("change", () => {
        input.checked ? S.topics.add(t) : S.topics.delete(t);
        sync();
        if (!reduced.matches) tile.animate([{ transform: "scale(1)" }, { transform: `scale(${input.checked ? 1.04 : 0.97})` }, { transform: "scale(1)" }], { duration: 220, easing: EASE_OUT });
      });
      return h("li", {}, tile);
    }));
    if (dir) Array.from(tiles.children).forEach((li, i) => slideIn(li, dir, Math.min(i, 12) * 30));
    sync();
  }

  function setTopics(next: string[]): void {
    S.topics = new Set(next);
    sync();
  }

  function sync(): void {
    root.dataset.s = S.subject.id;
    tabBtns.forEach((b, i) => {
      const on = SUBJECTS[i] === S.subject;
      b.setAttribute("aria-current", String(on));
      if (on) tabsFx.moveTo(b);
    });
    subs.querySelectorAll<HTMLElement>(".chip").forEach((c) => {
      const on = c.dataset.g === S.group;
      c.setAttribute("aria-current", String(on));
      if (on) subsFx.moveTo(c);
    });
    tiles.querySelectorAll<HTMLInputElement>("input").forEach((i) => { i.checked = S.topics.has(i.dataset.t!); });
    const total = curGroup().topics.length, n = S.topics.size;
    const unit = S.subject.id === "mix" ? "bagian" : "topik";
    picked.textContent = `${n} dari ${total} dipilih`;
    level.set(S.level);
    levelHint.textContent = LEVELS.find((l) => l.id === S.level)!.hint;
    count.set(S.count);
    sumMain.textContent = barMain.textContent = `${S.count} soal · ${levelLabel()}`;
    sumSub.textContent = n ? `${n} ${unit} ${S.subject.label} · skor maksimal ${S.count * 3}` : `Pilih minimal satu ${unit} dulu.`;
    sumSub.classList.toggle("is-warn", !n);
    goBtn.disabled = barBtn.disabled = n === 0 && !needKey;
  }

  drawGroups(0);
  return root;
}

async function generate(): Promise<void> {
  if (!getKey()) { S.editKey = true; render(); return; }
  S.error = "";
  S.abort = new AbortController();
  go("loading");
  try {
    S.quiz = await generateQuiz({ subject: S.subject, group: curGroup(), topics: [...S.topics], level: S.level, count: S.count }, S.abort.signal);
    S.picks = S.quiz.questions.map(() => null);
    go("quiz");
  } catch (e) {
    if (!S.abort.signal.aborted) S.error = e instanceof Error ? e.message : String(e);
    go("setup");
  }
}

const LOOP = "M120 120C150 80 212 80 212 120S150 160 120 120 28 80 28 120 90 160 120 120Z";
const LOADING_ART = `<svg viewBox="0 0 240 240">
  <path d="${LOOP}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 12" opacity=".7"/>
  <g transform="scale(.9)">${PLANE}<animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto" path="${LOOP}"/></g>
</svg>`;

function loadingView(): HTMLElement {
  const loop = art("lift", LOADING_ART);
  if (reduced.matches) loop.querySelector("svg")!.pauseAnimations();
  return h("div", { class: "loading wrap", role: "status" },
    loop,
    h("h1", { class: "loading-title" }, `Menyusun ${S.count} soal…`),
    h("p", { class: "muted" }, "Soal yang lebih banyak butuh waktu lebih lama."),
    h("button", { type: "button", class: "btn secondary", onclick: () => S.abort?.abort() }, "Batalkan"),
  );
}

/* ---------- quiz & review ---------- */

function speak(text: string): void {
  speechSynthesis.cancel();
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const speakers: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^([^:]{1,24}):\s*(.+)$/);
    const who = m ? m[1] : "";
    let i = speakers.indexOf(who);
    if (i < 0) i = speakers.push(who) - 1;
    const u = new SpeechSynthesisUtterance(m ? m[2] : line);
    u.lang = "en-US";
    u.rate = 0.9;
    u.pitch = i % 2 ? 1.25 : 0.85;
    if (voices.length) u.voice = voices[i % voices.length];
    speechSynthesis.speak(u);
  }
}

function passageBlock(p: Passage, from: number, to: number, review: boolean, i: number): HTMLElement {
  const range = from === to ? `soal ${from}` : `soal ${from}–${to}`;
  const canSpeak = "speechSynthesis" in window;
  if (p.type === "dialogue") {
    return h("section", { class: "passage", style: `--i:${i}` },
      h("h3", {}, `Dialog untuk ${range}`),
      canSpeak && !review ? h("button", { type: "button", class: "btn secondary", onclick: () => speak(p.text) }, icon("speaker"), "Putar dialog") : null,
      !canSpeak || review
        ? h("p", { class: "ptext" }, p.text)
        : h("p", { class: "muted" }, "Dengarkan, lalu jawab. Dialog boleh diputar ulang. Transkrip muncul setelah kamu mengumpulkan."),
    );
  }
  return h("section", { class: "passage", style: `--i:${i}` },
    h("h3", {}, p.title ? `${p.title} (${range})` : `Teks untuk ${range}`),
    h("p", { class: "ptext" }, p.text),
  );
}

function questionBlock(q: Question, i: number, review: boolean): HTMLElement {
  const id = `q${i}`;
  const picked = S.picks[i];
  const head = (extra: Kid) => h("div", { class: "q-head" },
    h("span", { class: "q-no" }, String(i + 1)),
    h("div", { class: "q-main" }, q.tag ? h("span", { class: "q-tag" }, q.tag) : null, h("p", { class: "q-text", id }, q.q)),
    extra);

  if (!review) {
    const btns: HTMLButtonElement[] = [];
    q.options.forEach((text, j) => {
      btns.push(h("button", {
        type: "button", class: "opt", "aria-pressed": "false",
        onclick: () => {
          S.picks[i] = S.picks[i] === j ? null : j;
          btns.forEach((b, k) => b.setAttribute("aria-pressed", String(S.picks[i] === k)));
          updateBar();
        },
      }, h("span", { class: "letter" }, "ABCD"[j]), h("span", { class: "otext" }, text)));
    });
    return h("article", { class: "q", style: `--i:${Math.min(i, 8)}` }, head(null), h("div", { class: "opts", role: "group", "aria-labelledby": id }, ...btns));
  }

  const pts = picked === null ? "0" : picked === q.answer ? "+3" : "−1";
  const opts = q.options.map((text, j) => {
    const right = j === q.answer, mine = j === picked;
    const label = right ? (mine ? "Jawabanmu, benar" : "Jawaban benar") : mine ? "Jawabanmu" : null;
    return h("div", { class: `opt${right ? " is-right" : mine ? " is-wrong" : ""}` },
      h("span", { class: "letter" }, "ABCD"[j]),
      h("span", { class: "otext" }, text),
      label ? h("span", { class: "tag" }, icon(right ? "check" : "x"), label) : null);
  });
  return h("article", { class: "q" },
    head(h("span", { class: `pts ${picked === null ? "blank" : picked === q.answer ? "right" : "wrong"}` }, pts)),
    h("div", { class: "opts", role: "group", "aria-labelledby": id }, ...opts),
    picked === null ? h("p", { class: "muted" }, "Tidak dijawab.") : null,
    q.explanation ? h("p", { class: "explain" }, h("strong", {}, "Pembahasan: "), q.explanation) : null,
  );
}

function questionList(review: boolean): HTMLElement {
  const quiz = S.quiz!;
  const range = new Map<string, [number, number]>();
  quiz.questions.forEach((q, i) => {
    if (q.passage) range.set(q.passage, [range.get(q.passage)?.[0] ?? i + 1, i + 1]);
  });
  const wrap = h("div", { class: "qs" });
  const shown = new Set<string>();
  quiz.questions.forEach((q, i) => {
    if (q.passage && !shown.has(q.passage)) {
      shown.add(q.passage);
      const [a, b] = range.get(q.passage)!;
      wrap.append(passageBlock(quiz.passages[q.passage], a, b, review, Math.min(i, 8)));
    }
    wrap.append(questionBlock(q, i, review));
  });
  return wrap;
}

// Klik pertama meminta konfirmasi (4 detik), klik kedua menjalankan aksi.
function confirmClick(btn: HTMLButtonElement, armedText: () => string | null, run: () => void): HTMLButtonElement {
  const normal = btn.textContent ?? "";
  let timer = 0;
  btn.addEventListener("click", () => {
    const msg = timer ? null : armedText();
    if (msg) {
      btn.textContent = msg;
      timer = window.setTimeout(() => { timer = 0; btn.textContent = normal; }, 4000);
    } else {
      clearTimeout(timer);
      run();
    }
  });
  return btn;
}

function quizHead(): HTMLElement {
  return h("header", { class: "quiz-head" },
    h("p", { class: "quiz-meta" }, `${S.quiz!.questions.length} soal · ${levelLabel()}`),
    h("h1", { class: "view-title" }, `${S.subject.label} · ${curGroup().label}`));
}

function quizView(): HTMLElement {
  const total = S.quiz!.questions.length;
  const status = h("span", { class: "bar-status", "aria-live": "polite" });
  const meter = h("span", { class: "meter-fill" });
  updateBar = () => {
    const done = S.picks.filter((p) => p !== null).length;
    status.textContent = `${done} dari ${total} dijawab`;
    meter.style.transform = `scaleX(${done / total})`;
  };
  updateBar();

  const blanks = () => S.picks.filter((p) => p === null).length;
  const submit = confirmClick(h("button", { type: "button", class: "btn primary" }, "Kumpulkan"), () => (blanks() ? `${blanks()} soal kosong. Kumpulkan?` : null), () => go("result"));
  const cancel = confirmClick(h("button", { type: "button", class: "btn secondary" }, "Batalkan"), () => "Yakin batalkan?", () => go("setup"));

  return h("div", { class: "quiz wrap", "data-s": S.subject.id },
    quizHead(),
    questionList(false),
    h("div", { class: "bar" },
      h("div", { class: "bar-info" }, status, h("span", { class: "meter", "aria-hidden": "true" }, meter)),
      cancel, submit),
  );
}

const ARC = "M24 152A136 136 0 0 1 296 152";

function resultView(): HTMLElement {
  const sc = scoreQuiz(S.quiz!, S.picks);
  const flight = art("flight", `<svg viewBox="0 0 320 176">
    <path d="${ARC}" class="flight-track"/>
    <path d="${ARC}" class="flight-done" pathLength="1"/>
    <g class="flight-plane"><path transform="translate(-12 -12)" d="${ICONS.plane}"/></g>
  </svg>`);
  const num = h("span", { class: "score-num" }, "0");
  const root = h("div", { class: "quiz wrap", "data-s": S.subject.id },
    h("section", { class: "result" },
      h("div", { class: "result-dial" }, flight,
        h("p", { class: "score" }, h("span", { class: "score-label" }, "Skor kamu"), num, h("span", { class: "score-max" }, `dari ${sc.max}`))),
      h("p", { class: "breakdown" },
        h("span", { class: "right" }, `Benar ${sc.right} (+${sc.right * 3})`),
        h("span", { class: "wrong" }, `Salah ${sc.wrong} (−${sc.wrong})`),
        h("span", {}, `Kosong ${sc.blank}`)),
      h("p", { class: "muted" }, "Soal dibuat oleh AI dan bisa keliru. Kalau sebuah jawaban terasa janggal, cek ke guru atau buku."),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn primary", "data-k": "again", onclick: generate }, icon("refresh"), "Soal baru, pengaturan sama"),
        h("button", { type: "button", class: "btn secondary", onclick: () => go("setup") }, "Ubah pengaturan"),
      ),
    ),
    quizHead(),
    questionList(true),
  );
  requestAnimationFrame(() => flyScore(flight, num, sc.points, sc.max));
  return root;
}

// Skor dihitung naik sambil pesawat terbang di busur, sampai sejauh bagian skor maksimal yang diraih.
function flyScore(flight: HTMLElement, num: HTMLElement, points: number, max: number): void {
  const path = flight.querySelector<SVGPathElement>(".flight-done")!;
  const plane = flight.querySelector<SVGGElement>(".flight-plane")!;
  const len = path.getTotalLength();
  const share = Math.min(1, Math.max(0, points / max));
  const place = (t: number) => {
    const at = Math.max(0.001, share * t) * len;
    const p = path.getPointAtLength(at), q = path.getPointAtLength(Math.min(len, at + 1));
    plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI})`);
    path.style.strokeDashoffset = String(1 - share * t);
    const v = Math.round(points * t);
    num.textContent = v < 0 ? `−${-v}` : String(v);
  };
  if (reduced.matches) return place(1);
  const start = performance.now(), dur = 1100;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / dur);
    place(1 - Math.pow(1 - t, 3));
    if (t < 1 && num.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- start ---------- */

buildScene(document.getElementById("scene")!);
document.getElementById("start")!.addEventListener("click", () => scrollToSetup(true));
selectGroup("all");
render();
