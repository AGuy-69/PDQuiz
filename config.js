// Isi GROQ_API_KEY di sini, ATAU biarkan kosong lalu tempel key lewat halaman (tersimpan di browser masing-masing).
// Peringatan: key di file ini terbaca siapa pun yang membuka situs. Pakai key khusus dengan batas pemakaian.
const CONFIG = {
  GROQ_API_KEY: "",
  MODEL: "openai/gpt-oss-120b",   // model Groq; cek console.groq.com/docs/models bila error "model not found"
  REASONING_EFFORT: "medium",     // low | medium | high untuk model gpt-oss; kosongkan ("") untuk model lain
};
