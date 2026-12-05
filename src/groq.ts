declare const CONFIG: { GROQ_API_KEY: string; MODEL: string; REASONING_EFFORT: string };

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const KEY_STORE = "groq_api_key";

const getKey = (): string => CONFIG.GROQ_API_KEY || localStorage.getItem(KEY_STORE) || "";

const LEVEL_TEXT: Record<Level, string> = {
  mudah: "MUDAH: konsep dasar, satu langkah, setara materi kelas VII.",
  sedang: "SEDANG: dua sampai tiga langkah, setara materi kelas VIII-IX.",
  sulit: "SULIT: bertahap dan menuntut penalaran, setara soal seleksi masuk SMA unggulan atau olimpiade tingkat SMP. Pengecoh memakai kesalahan konsep yang umum.",
  campuran: "CAMPURAN seperti tes seleksi asli: sekitar 30% mudah, 40% sedang, 30% sulit.",
};

const ENGLISH_RULES = `Aturan Bahasa Inggris:
- Soal reading memakai teks pendek (80-150 kata), 3-4 soal per teks. Taruh teks di "passages" (type "text") dan acu lewat id.
- Jenis teks mengikuti topik (descriptive, recount, announcement, procedure, email/personal letter, argumentative article, report, advertisement).
- "Comparative data": tulis data perbandingan sebagai tabel teks (satu baris per baris, kolom dipisah " | ") di dalam teks, lalu tanyakan perbandingannya.
- Soal listening (topik Interactional Conversation): passage type "dialogue", 6-10 baris, format "Nama: kalimat" satu baris per ucapan, 2-3 soal per dialog tentang tujuan, detail, atau kesimpulan.
- Bila ada topik listening dan reading sekaligus, perbandingannya sekitar 1:3.
- Teks, soal, dan opsi dalam Bahasa Inggris; "explanation" dalam Bahasa Indonesia.`;

interface Part { subject: Subject; label: string; topics: string[] }

function partsOf(p: Params): Part[] {
  if (p.subject.id !== "mix") {
    const label = p.group.id === "all" ? `${p.subject.label} (simulasi semua materi)` : `${p.subject.label}, ${p.group.label}`;
    return [{ subject: p.subject, label, topics: p.topics }];
  }
  return p.topics.flatMap((k) => {
    const m = MIX_PARTS.get(k);
    return m ? [{ subject: m.subject, label: k, topics: m.group.topics }] : [];
  });
}

function buildPrompt(p: Params): string {
  const parts = partsOf(p);
  const subjects = [...new Set(parts.map((x) => x.subject))];
  const mix = p.subject.id === "mix";
  const where = mix ? "campuran, sedikit dari setiap bagian di bawah" : parts[0].label;
  const rules = subjects.map((s) => (s.lang === "en" ? ENGLISH_RULES : s.notes ?? "")).filter(Boolean).join("\n\n");
  const langLine = subjects.every((s) => s.lang === "en")
    ? ""
    : "Bahasa soal, opsi, dan pembahasan: Indonesia" + (subjects.some((s) => s.lang === "en") ? " (kecuali Bahasa Inggris, ikuti aturannya)." : ".");
  return `Kamu penyusun soal tes seleksi masuk SMA (PPDB SMA Pradita Dirgantara) untuk lulusan SMP kelas VII-IX, Kurikulum Indonesia.
Buat TEPAT ${p.count} soal pilihan ganda: ${where}.

Topik (sebarkan merata, jangan ada soal yang mirip):
${parts.map((x) => `${x.label}:\n- ${x.topics.join("\n- ")}`).join("\n\n")}
${mix ? `Sebarkan soal merata ke semua bagian, kira-kira sama banyak per mata pelajaran. Bila soal lebih sedikit dari jumlah bagian, pilih bagian secara acak. Isi "tag" dengan nama mata pelajaran (${subjects.map((s) => s.label).join(", ")}).\n` : ""}
Tingkat kesulitan: ${LEVEL_TEXT[p.level]}
${langLine}
${rules}

Aturan:
- 4 opsi, tepat satu benar. Dilarang opsi "semua benar", "A dan B benar", dan sejenisnya. Pengecoh harus masuk akal.
- Tulis setiap ekspresi matematika, rumus, pangkat, satuan berpangkat, dan rumus kimia dalam LaTeX di antara $...$, misalnya $\\\\frac{3}{4}$, $x^{2} - 5x + 6 = 0$, $\\\\sqrt{2}$, $45^{\\\\circ}$, $\\\\mathrm{m/s^{2}}$, $\\\\mathrm{H_{2}SO_{4}}$. Rumus panjang di "q" atau "explanation" boleh memakai $$...$$; opsi selalu memakai $...$.
- Karena balasannya JSON, setiap backslash LaTeX ditulis ganda: "$\\\\times$", bukan "$\\times$".
- Jangan pakai tanda $ untuk uang; tulis "Rp" atau "dolar". Selain LaTeX, jangan pakai markdown.
- Soal tidak boleh membutuhkan gambar. Deskripsikan bangun, grafik, atau data dengan kata-kata atau tabel teks.
- Hitung dan verifikasi jawaban dengan teliti sebelum menulisnya.
- "explanation": 1-3 kalimat, langkah atau konsep kunci.
- "answer": indeks opsi benar (0-3).

Balas HANYA dengan JSON, bentuk persis:
{"passages":[{"id":"p1","type":"text","title":"","text":""}],"questions":[{${mix ? '"tag":"",' : ""}"passage":"p1","q":"","options":["","","",""],"answer":0,"explanation":""}]}
Isi "passages" dengan [] dan "passage" dengan null bila soal berdiri sendiri.`;
}

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Batas kepercayaan: output model tidak dipercaya, bentuknya divalidasi dan soal rusak dibuang.
// Model sering lupa menggandakan backslash LaTeX di dalam JSON. Backslash yang bukan escape JSON yang sah
// (misalnya \sqrt atau \pi) digandakan sebelum JSON.parse supaya parse tidak gagal.
function escapeStrayBackslashes(json: string): string {
  return json.replace(/\\(["\\/bfnrt]|u[0-9a-fA-F]{4})|\\/g, (m, ok) => (ok ? m : "\\\\"));
}

// Escape yang sah tapi salah arti (\frac jadi form feed + "rac", \times jadi tab + "imes", \neq jadi baris baru + "eq")
// dikembalikan menjadi perintah LaTeX, hanya di dalam $...$ supaya baris baru di teks biasa tidak tersentuh.
const TEX_CONTROL: Record<string, string> = { "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t" };
function fixTex(s: string): string {
  return s.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, (m) => m.replace(/[\b\f\r\t]|\n(?=[a-zA-Z])/g, (c) => TEX_CONTROL[c]));
}

function parseQuiz(text: string): Quiz {
  let raw: any;
  try { raw = JSON.parse(escapeStrayBackslashes(text)); } catch { throw new Error("Respons AI tidak bisa dibaca. Coba buat ulang."); }

  const passages: Record<string, Passage> = {};
  for (const p of Array.isArray(raw?.passages) ? raw.passages : []) {
    if (p?.id && p?.text) passages[String(p.id)] = { id: String(p.id), title: fixTex(String(p.title ?? "")), text: fixTex(String(p.text)), type: p.type === "dialogue" ? "dialogue" : "text" };
  }

  const questions: Question[] = [];
  for (const r of Array.isArray(raw?.questions) ? raw.questions : []) {
    const opts: string[] = Array.isArray(r?.options) ? r.options.map((o: unknown) => fixTex(String(o).replace(/^\s*[A-D][.)]\s+/, ""))) : [];
    if (!r?.q || opts.length !== 4 || !Number.isInteger(r.answer) || r.answer < 0 || r.answer > 3) continue;
    // Opsi skala sikap (Sangat setuju ... Sangat tidak setuju) harus tetap berurutan; selain itu diacak
    // karena model cenderung menaruh jawaban benar di posisi yang sama.
    const order = opts.every((o) => /setuju/i.test(o)) ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]);
    questions.push({
      tag: r.tag ? String(r.tag) : undefined,
      q: fixTex(String(r.q)),
      options: order.map((i) => opts[i]),
      answer: order.indexOf(r.answer),
      explanation: fixTex(String(r.explanation ?? "")),
      passage: r.passage && passages[String(r.passage)] ? String(r.passage) : undefined,
    });
  }
  if (!questions.length) throw new Error("AI tidak menghasilkan soal yang valid. Coba buat ulang.");

  // Soal satu teks harus berdampingan supaya teksnya tampil sekali di atas.
  const rank = (q: Question) => questions.findIndex((x) => x === q || (q.passage !== undefined && x.passage === q.passage));
  const ranks = new Map(questions.map((q) => [q, rank(q)] as const)); // hitung dulu, jangan baca array saat di-sort
  questions.sort((a, b) => ranks.get(a)! - ranks.get(b)!);
  return { passages, questions };
}

function errorText(status: number, data: any): string {
  if (status === 401) return "API key ditolak Groq. Periksa kembali key-nya.";
  if (status === 429) return "Batas pemakaian Groq tercapai. Tunggu sebentar, lalu coba lagi.";
  if (status === 413) return "Permintaan terlalu besar untuk batas akun Groq. Kurangi jumlah soal.";
  if (data?.error?.code === "json_validate_failed") return "Respons AI tidak berbentuk JSON yang benar. Coba buat ulang.";
  return data?.error?.message ?? `Groq mengembalikan error ${status}.`;
}

async function generateQuiz(p: Params, signal: AbortSignal): Promise<Quiz> {
  const body: Record<string, unknown> = {
    model: CONFIG.MODEL,
    messages: [{ role: "user", content: buildPrompt(p) }],
    response_format: { type: "json_object" },
    temperature: 0.6,
    max_completion_tokens: 16000,
  };
  if (CONFIG.REASONING_EFFORT) body.reasoning_effort = CONFIG.REASONING_EFFORT;

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getKey()}` },
      body: JSON.stringify(body),
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new Error("Tidak bisa terhubung ke Groq. Cek koneksi internet.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(errorText(res.status, data));
  return parseQuiz(data?.choices?.[0]?.message?.content ?? "");
}