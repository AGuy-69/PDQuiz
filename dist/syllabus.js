"use strict";
// Sumber: Kisi-kisi Tes Akademik 1, PPDB SMA Pradita Dirgantara TA 2027/2028 (SMP, kelas VII-IX).
// Fakta Litpers dari "Panduan Persiapan Tes Litpers Seleksi SMA Pradita Dirgantara" (Nov 2026, disusun dari informasi publik).
const LITPERS_NOTES = `Konteks: Litpers (Penelitian Personel, tes mental ideologi) seleksi SMA Pradita Dirgantara, SMA berasrama binaan TNI AU di Boyolali. Soal berupa pengetahuan kebangsaan dan sikap setingkat pelajar. Gunakan HANYA fakta berikut:
- Pancasila: lambang sila 1 bintang, 2 rantai, 3 pohon beringin, 4 kepala banteng, 5 padi dan kapas. 1 Juni 1945 pidato Soekarno (Hari Lahir Pancasila); 22 Juni 1945 Panitia Sembilan merumuskan Piagam Jakarta; 18 Agustus 1945 PPKI mengesahkan Pembukaan UUD 1945 (sila pertama menjadi "Ketuhanan Yang Maha Esa"); 1 Oktober Hari Kesaktian Pancasila. Kedudukan: dasar negara, ideologi negara, pandangan hidup bangsa, sumber dari segala sumber hukum (UU No. 12 Tahun 2011 Pasal 2).
- Garuda Pancasila: bulu 17 di tiap sayap, 8 di ekor, 19 di pangkal ekor, 45 di leher (17-8-1945); Pasal 36A UUD 1945, semboyan Bhinneka Tunggal Ika.
- UUD 1945: empat tujuan negara (Alinea IV): melindungi segenap bangsa dan tumpah darah Indonesia, memajukan kesejahteraan umum, mencerdaskan kehidupan bangsa, ikut melaksanakan ketertiban dunia. Pasal 1 ayat 1 negara kesatuan berbentuk republik, ayat 2 kedaulatan di tangan rakyat, ayat 3 negara hukum; Pasal 27 ayat 3 dan Pasal 30 ayat 1 bela negara; Pasal 29 kebebasan beragama; Pasal 31 pendidikan; Pasal 37 ayat 5 bentuk NKRI tidak dapat diubah. Diamandemen empat kali (1999-2002); Pembukaan tidak diubah.
- NKRI: negara kepulauan, lebih dari 17.000 pulau, 38 provinsi, lebih dari 1.300 suku bangsa. Deklarasi Djuanda 13 Desember 1957 (Hari Nusantara), diakui dunia lewat UNCLOS 1982. Wawasan Nusantara: cara pandang yang mengutamakan persatuan wilayah dan bangsa.
- Bhinneka Tunggal Ika: dari Kakawin Sutasoma karya Mpu Tantular (Majapahit, abad ke-14), artinya berbeda-beda tetapi tetap satu. Empat konsensus dasar: Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika.
- Sejarah: Budi Utomo 20 Mei 1908 (Hari Kebangkitan Nasional); Sumpah Pemuda 28 Oktober 1928; Proklamasi 17 Agustus 1945 oleh Soekarno-Hatta di Jalan Pegangsaan Timur 56; 18 Agustus 1945 PPKI memilih Soekarno presiden dan Hatta wakil presiden; Hari TNI 5 Oktober; Pertempuran Surabaya 10 November 1945 (Hari Pahlawan); Hari TNI AU 9 April 1946.
- TNI AU: semboyan Swa Bhuwana Paksa (Sayap Pelindung Tanah Air); KSAU pertama Suryadi Suryadarma (Bapak Angkatan Udara); Hari Bakti TNI AU 29 Juli 1947, pesawat Dakota VT-CLA ditembak jatuh di Bantul, gugur Adisutjipto, Abdulrachman Saleh, dan Adisumarmo; bandara Adi Soemarmo di Boyolali dekat sekolah. Pembanding: semboyan TNI AL Jalesveva Jayamahe, TNI AD Kartika Eka Paksi.
- Bela negara (UU No. 23 Tahun 2019), lima nilai dasar: cinta tanah air; sadar berbangsa dan bernegara; setia pada Pancasila; rela berkorban; kemampuan awal bela negara. Bela negara tidak harus mengangkat senjata; contoh pelajar: belajar sungguh-sungguh, disiplin, upacara khidmat, tidak menyebar hoaks, menolak perundungan, menjauhi narkoba dan judi online.
- Pedoman prajurit (pengetahuan tambahan, jangan terlalu sulit): Sapta Marga 7 butir, Sumpah Prajurit 5 butir (Pasal 35 UU No. 34 Tahun 2004), 8 Wajib TNI.
- Ancaman bagi pelajar dan sikap tepat: radikalisme dan terorisme (menolak, menjauhi, melapor ke guru atau orang tua); ideologi terlarang (TAP MPRS No. XXV/MPRS/1966); separatisme; intoleransi dan SARA (hormati perbedaan, tegur dengan baik); hoaks dan ujaran kebencian (saring sebelum sharing, cek sumber resmi); narkoba, rokok, miras (tolak tegas); judi online dan pinjol ilegal; perundungan (jangan ikut-ikutan, bela korban, lapor pembina); pornografi (keluar grup, hapus, jangan sebarkan).
- SMA Pradita Dirgantara: SMA berasrama di Boyolali, binaan TNI AU, angkatan pertama 2018; kurikulum nasional dipadukan dengan Cambridge dan IB Diploma Programme (IB World School sejak 2021); siswa dari seluruh Indonesia lewat jalur mandiri, subsidi, dan beasiswa penuh; mulai kelas 11 siswa dibimbing sesuai tujuan kuliah (PTN, luar negeri, sekolah kedinasan dan akademi militer).
- Alur seleksi (pola 2026, bisa berubah): administrasi (unggah berkas); seleksi daerah di Lanud (tes akademik CAT IPA, Matematika, Bahasa Inggris, psikotes, tes kesehatan, Litpers, English speaking test); seleksi pusat di Boyolali (bootcamp beberapa hari termasuk wawancara).
- Wawancara: ucapkan salam, tunggu dipersilakan duduk, duduk tegak, panggil Bapak/Ibu, jawab lengkap sekitar 30-60 detik, ucapkan terima kasih. Lima prinsip: jujur; konsisten (formulir, tes tertulis, dan wawancara harus sama); pakai kata-kata sendiri (bukan hafalan); sopan, tegas, percaya diri; akui jika tidak tahu dan meralat jawaban yang salah. Dihindari: berbohong atau menutupi data, jawaban hafalan kata per kata, menjelekkan sekolah lama atau guru atau orang tua, sikap tidak sopan, mempercayai calo.

Aturan soal Litpers:
- Jangan menanyakan nama pejabat saat ini, angka persyaratan pendaftaran, atau apa pun di luar fakta di atas.
- Soal sikap dan situasi: tepat satu pilihan yang paling sesuai dengan nilai Pancasila, kejujuran, persatuan, dan prosedur yang benar (menolak, mengingatkan, melapor). Pengecoh: diam saja, ikut-ikutan, membalas kasar, berbohong.
- Pernyataan sikap: opsi persis "Sangat setuju", "Setuju", "Tidak setuju", "Sangat tidak setuju" (urutan itu), dengan pernyataan yang jawaban terbaiknya jelas satu (misalnya menolak penggantian Pancasila). Hindari pernyataan jebakan yang jawabannya bisa dua.
- Tingkat SULIT: situasi dilematis dengan beberapa pilihan yang tampak baik; tentukan yang paling tepat.`;
const SUBJECTS = [
    {
        id: "mat", label: "Matematika", icon: "calculator", lang: "id",
        groups: [
            { id: "bilangan", label: "Bilangan", topics: ["Operasi Bilangan", "Perbandingan", "Pola Barisan Bilangan", "Barisan dan Deret"] },
            { id: "aljabar", label: "Aljabar", topics: ["Bentuk Aljabar", "Sistem Persamaan Linear Satu/Dua/Tiga Variabel", "Himpunan", "Relasi atau Fungsi", "Persamaan Garis Lurus"] },
            { id: "geometri", label: "Geometri dan Pengukuran", topics: ["Garis dan Sudut", "Bangun Datar", "Bangun Ruang", "Kesebangunan dan Kekongruenan"] },
            { id: "statistika", label: "Statistika dan Peluang", topics: ["Penyajian Data", "Ukuran Pemusatan Data", "Peluang"] },
        ],
    },
    {
        id: "ipa", label: "IPA", icon: "beaker", lang: "id",
        groups: [
            { id: "fisika", label: "Fisika", topics: ["Besaran dan Pengukuran", "Suhu dan Kalor", "Usaha dan Energi", "Tata Surya", "Gerak Lurus", "Tekanan", "Getaran dan Gelombang", "Cahaya dan Alat Optik (Cermin dan Mata)", "Listrik Statis", "Listrik Dinamis", "Kemagnetan dan Induksi Elektromagnetik"] },
            { id: "biologi", label: "Biologi", topics: ["Klasifikasi Makhluk Hidup", "Sistem Organisasi Kehidupan", "Interaksi Makhluk Hidup dengan Lingkungannya", "Pencemaran Lingkungan", "Struktur dan Fungsi Tumbuhan", "Sistem Pencernaan Manusia", "Sistem Peredaran Darah Manusia", "Sistem Pernapasan Manusia", "Sistem Ekskresi Manusia", "Bioteknologi", "Perkembangbiakan Tumbuhan dan Hewan", "Teknologi Ramah Lingkungan", "Pewarisan Sifat", "Sistem Reproduksi Manusia"] },
            { id: "kimia", label: "Kimia", topics: ["Karakteristik dan klasifikasi zat", "Perubahan materi", "Pemisahan campuran", "Struktur atom dan sistem periodik", "Senyawa dan persamaan reaksi sederhana", "Larutan, asam, basa, dan pH", "Konsentrasi larutan", "Stoikiometri dasar", "Kimia lingkungan", "Kimia dalam kehidupan sehari-hari"] },
        ],
    },
    {
        id: "eng", label: "Bahasa Inggris", short: "B. Inggris", icon: "language", lang: "en",
        groups: [
            { id: "listening", label: "Listening", topics: ["Interactional Conversation (Listening)"] },
            { id: "reading", label: "Reading", topics: ["Descriptive text", "Recount text", "Announcement", "Procedure text", "Email / Personal Letter", "Argumentative Article", "Report text", "Advertisement", "Comparative data"] },
        ],
    },
    {
        id: "litpers", label: "Litpers", icon: "shield", lang: "id", notes: LITPERS_NOTES,
        groups: [
            { id: "kebangsaan", label: "Kebangsaan", topics: ["Pancasila", "UUD 1945", "NKRI dan Wawasan Nusantara", "Bhinneka Tunggal Ika", "Tonggak sejarah penting", "TNI Angkatan Udara", "Bela negara bagi pelajar"] },
            { id: "sikap", label: "Sikap dan Situasi", topics: ["Ancaman bagi pelajar (radikalisme, hoaks, narkoba, judi online)", "Toleransi dan SARA", "Kejujuran dan integritas", "Perundungan dan kehidupan asrama", "Musyawarah dan kerja kelompok", "Pernyataan sikap (setuju / tidak setuju)"] },
            { id: "pradita", label: "Pradita dan Wawancara", topics: ["Sekilas SMA Pradita Dirgantara", "Alur seleksi Pradita", "Sikap dan etika wawancara", "Lima prinsip menjawab wawancara"] },
        ],
    },
];
// "Campuran": sedikit dari tiap bagian. Topik yang dicentang adalah bagian (mata pelajaran + submateri).
const partKey = (s, g) => `${s.label} · ${g.label}`;
const MIX_PARTS = new Map();
for (const s of SUBJECTS)
    for (const g of s.groups)
        MIX_PARTS.set(partKey(s, g), { subject: s, group: g });
SUBJECTS.push({
    id: "mix", label: "Campuran", icon: "squares", lang: "id", simCount: 20, allLabel: "Semua materi",
    groups: [{ id: "akademik", label: "Akademik (tanpa Litpers)", topics: [...MIX_PARTS.keys()].filter((k) => !k.startsWith("Litpers")) }],
    all: [...MIX_PARTS.keys()],
});
// "Simulasi" = semua topik satu mata pelajaran, seperti tes aslinya (40 soal).
function groupsOf(s) {
    return [{ id: "all", label: s.allLabel ?? "Simulasi", topics: s.all ?? s.groups.flatMap((g) => g.topics) }, ...s.groups];
}
const LEVELS = [
    { id: "mudah", label: "Mudah", hint: "Konsep dasar, satu langkah." },
    { id: "sedang", label: "Sedang", hint: "Dua sampai tiga langkah." },
    { id: "sulit", label: "Sulit", hint: "Bertahap dan butuh penalaran." },
    { id: "campuran", label: "Seleksi", hint: "Campuran mudah sampai sulit, seperti tes aslinya." },
];
const COUNTS = [5, 10, 20, 40];
