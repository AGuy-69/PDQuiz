type Level = "mudah" | "sedang" | "sulit" | "campuran";

interface Group { id: string; label: string; topics: string[] }
interface Subject {
  id: string; label: string; icon: IconName; lang: "id" | "en"; groups: Group[];
  short?: string;      // nama pendek untuk layar sempit
  notes?: string;      // fakta dan aturan khusus mata pelajaran, ditambahkan ke prompt
  all?: string[];      // isi tab "semua" bila bukan gabungan semua grup
  allLabel?: string;   // nama tab "semua"
  simCount?: number;   // jumlah soal bawaan
}

interface Passage { id: string; title: string; text: string; type: "text" | "dialogue" }
interface Question { tag?: string; q: string; options: string[]; answer: number; explanation: string; passage?: string }
interface Quiz { passages: Record<string, Passage>; questions: Question[] }

interface Params { subject: Subject; group: Group; topics: string[]; level: Level; count: number }