# Latihan Tes Akademik 1 (PPDB SMA Pradita Dirgantara 2027/2028)

Buka `index.html` langsung di browser. Tidak perlu server atau build, `dist/` sudah berisi hasil kompilasi.

## Setup
1. Buka `config.js`. Isi `GROQ_API_KEY`, atau biarkan kosong: situs akan meminta key di halaman dan menyimpannya di browser itu.
2. Model default: `openai/gpt-oss-120b`. Ganti `MODEL` bila Groq menghentikannya (cek console.groq.com/docs/models).

## Mengubah kode
Edit file di `src/`, lalu jalankan `tsc -p .` (perlu TypeScript). Hasilnya masuk ke `dist/`.

- `src/syllabus.ts`  topik, submateri, tingkat, jumlah soal (dari kisi-kisi)
- `src/groq.ts`      prompt, panggilan API, validasi output
- `src/score.ts`     skor (benar +3, salah -1, kosong 0)
- `src/app.ts`       tampilan dan alur
- `src/liquid.ts`    indikator pil untuk tab, submateri, tingkat, dan jumlah soal
- `src/scene.ts`     pemandangan pembuka (SVG berlapis), pesawat kertas, dan paralaks
- `vendor/katex/`    KaTeX 0.16 (lisensi MIT) untuk menampilkan rumus LaTeX di soal, opsi, dan pembahasan
- `styles.css`       gaya; warna, jarak, sudut, bayangan, dan ukuran huruf ada di variabel `:root`
