export const WARTA_LIVE = "warta:live";
export const WARTA_DRAFT = "warta:draft";
export const WARTA_SECTIONS = [WARTA_LIVE, WARTA_DRAFT];
export const WARTA_MEDIA_PATH = "/api/warta/media/";
export const MAX_WARTA_IMAGE = 4 * 1024 * 1024;

export const BLOCK_NAMES = {
  masthead: "Kepala edisi",
  index: "Indeks dan pencarian",
  banner: "Banner redaksi",
  rubrics: "Isi rubrik",
  links: "Tautan redaksi",
};

export const RUBRIC_KEYS = ["berita", "artikel", "agenda"];
const rubric = (label, title, accent, description, categories) => ({
  label, title, accent, description,
  empty: "Belum ada {rubrik}",
  filtered: "Tidak ada {rubrik} yang cocok",
  categories: categories.map((name) => ({ key: name, label: name })),
});

export const WARTA_DEFAULTS = {
  blocks: Object.keys(BLOCK_NAMES).map((id) => ({ id, visible: true })),
  rubricOrder: RUBRIC_KEYS,
  masthead: {
    title: "Warta", accent: "SISFOR", breadcrumb: "Warta", home: "Beranda", breadcrumbLabel: "Breadcrumb",
    intro: "Kabar kampus, gagasan dosen & mahasiswa, dan agenda Program Studi Sistem Informasi UISI.",
    edition: "Tahun {tahun} · Edisi No. {edisi}", date: "Gresik, {tanggal}",
    count: "{jumlah} tulisan terbit", issue: "Dalam edisi ini", categories: "tulisan dari {jumlah} rubrik",
    showEdition: true, showIssue: true, mascot: "think",
    mascotText: "Koran pagi sudah terbit. Mau baca yang mana dulu?",
    showCover: true, coverMode: "otomatis", leadId: "", sideIds: "",
  },
  rubrics: {
    berita: rubric("Berita", "Kabar dari", "kampus", "Liputan kegiatan, prestasi, dan pengumuman akademik, disusun dari yang terbaru.", ["Prestasi", "Kegiatan", "Akademik", "Kerja Sama"]),
    artikel: rubric("Artikel", "Tulisan &", "gagasan", "Esai, catatan riset, dan kiat kuliah dari dosen, mahasiswa, dan praktisi mitra.", ["Opini", "Riset", "Tips Kuliah", "Industri"]),
    agenda: rubric("Agenda", "Catat", "tanggalnya", "Kuliah tamu, workshop, dan tenggat akademik. Sobek lembarnya untuk melihat acara berikutnya.", ["Akademik", "Kuliah Tamu", "Workshop", "Karier"]),
  },
  search: {
    tabs: "Rubrik Warta", label: "Cari di Warta", placeholder: "Cari judul, kategori, tempat…", clear: "Hapus",
    results: '{jumlah} hasil untuk "{kata}"', reset: "Lepas semua saringan",
    emptyText: "Redaksi sedang menyiapkan edisi berikutnya.",
    filteredText: "Coba kata lain atau lepas kategori yang dipilih.",
    illustration: "/lottie/empty-news.json", loadMore: "Muat edisi sebelumnya",
    moreTitle: "Itu edisi paling awal", moreBody: "Semua berita yang terbit sudah ditampilkan.",
    pageSize: 7,
  },
  banner: {
    title: "Punya kabar dari kegiatanmu?",
    body: "Lomba, kepanitiaan, atau riset kelompok bisa jadi berita. Kirim foto dan ringkasannya, redaksi yang menyunting.",
    label: "Kirim ke redaksi", href: "/kontak", dismissible: true, close: "Tutup banner",
  },
  closing: {
    label: "Lanjut ke halaman lain", number: "Halaman {nomor}",
    links: [
      { label: "Arsip prestasi", body: "Semua capaian dosen & mahasiswa per tahun", href: "/achievement" },
      { label: "Lowongan magang", body: "Posisi yang sedang dibuka mitra industri", href: "/magang#lowongan" },
      { label: "Layanan akademik", body: "Ajukan surat dan lacak prosesnya", href: "/layanan-akademik" },
    ],
  },
  picks: {
    title: "Pilihan", accent: "redaksi", show: true, mode: "otomatis", ids: "",
    previous: "Artikel sebelumnya", next: "Artikel berikutnya",
  },
  reader: {
    related: "Baca", relatedAccent: "berikutnya", showRelated: true,
    toc: "Daftar isi", tocTitle: "Di tulisan ini", share: "Bagikan", copied: "Tersalin",
    copiedTitle: "Tautan disalin", copiedBody: "Tempel di WhatsApp, LINE, atau grup kelasmu.",
    shareError: "Tidak bisa menyalin", shareErrorBody: "Salin alamat dari bilah peramban.",
    byline: "Redaksi Warta SISFOR", minutes: "{jumlah} menit baca", shortMinutes: "{jumlah} menit",
    footer: "", enlarge: "Perbesar foto: {gambar}", photo: "Foto", previousPhoto: "Foto sebelumnya",
    nextPhoto: "Foto berikutnya", close: "Tutup",
  },
  agenda: {
    title: "Agenda prodi", keyboard: "Kalender agenda. Gunakan panah kiri dan kanan untuk berpindah.",
    previous: "Sebelumnya", next: "Berikutnya", previousMonth: "Bulan sebelumnya", nextMonth: "Bulan berikutnya",
    detail: "Lihat brosur", previousSheet: "Kembalikan lembar", nextSheet: "Sobek, acara berikutnya",
    time: "Waktu", place: "Tempat", mode: "Mode",
    modes: { luring: "Luring", daring: "Daring", hibrid: "Hibrid" },
    eventLink: "Tautan acara", openLink: "Buka ruang daring", close: "Tutup",
    summary: "Keterangan acara akan dilengkapi redaksi.", calendar: "Tambahkan ke kalender",
    register: "Daftar", registerInfo: "Info pendaftaran", registerOpened: "Formulir pendaftaran dibuka di tab baru",
    registerPending: "Pendaftaran menyusul", registerPendingBody: "Tautan akan diumumkan redaksi menjelang acara.",
    downloaded: "Agenda diunduh", downloadedBody: "Buka berkas .ics untuk menambahkannya ke kalender ponselmu.",
    downloadError: "Tanggal agenda tidak valid", live: "Sedang berlangsung", past: "Sudah lewat",
    today: "Hari ini · {jumlah} jam lagi", tomorrow: "Besok", days: "{jumlah} hari lagi",
    hint: "Klik acara untuk membalik kalender ke tanggalnya; klik sekali lagi untuk membuka brosurnya.",
    empty: "Belum ada agenda terdekat", emptyBody: "Agenda baru akan muncul di sini begitu dijadwalkan redaksi.",
    emptyIllustration: "/lottie/calendar.json", archive: "Arsip agenda", archiveCount: "{jumlah} acara",
    archiveClose: "Lipat", archiveOpen: "Buka lipatan", zone: "WIB",
  },
  loading: {
    kicker: "Program Studi Sistem Informasi", curtain: "Mencetak edisi hari ini",
    index: "Mencetak edisi hari ini…", reader: "Menyiapkan halaman baca…",
  },
  seo: {
    title: "Warta — Berita, Artikel & Agenda | Sistem Informasi UISI",
    description: "Kabar kampus, tulisan dosen dan mahasiswa, serta agenda Program Studi Sistem Informasi UISI dalam satu halaman bergaya koran.",
    image: "", publisher: "Program Studi Sistem Informasi UISI",
    rssTitle: "Warta SISFOR — Sistem Informasi UISI",
    rssDescription: "Berita, artikel, dan agenda Program Studi Sistem Informasi UISI.",
    missing: "Tulisan tidak ditemukan — Warta SISFOR",
  },
};

export const WARTA_GROUPS = {
  masthead: "Kepala edisi", rubrics: "Rubrik dan kategori", search: "Pencarian dan keadaan kosong",
  banner: "Banner redaksi", closing: "Tautan redaksi", picks: "Pilihan redaksi",
  reader: "Halaman baca", agenda: "Kalender dan modal agenda", loading: "Pemuatan", seo: "SEO dan RSS",
};

export const WARTA_ILLUSTRATIONS = ["/lottie/empty-news.json", "/lottie/calendar.json"];
export const WARTA_MASCOTS = ["", "think", "wave", "confident", "proud", "thumbs-up", "run", "laugh"];
const UUID = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
export const wartaMediaId = (url) => typeof url === "string" ? url.match(new RegExp(`^${WARTA_MEDIA_PATH}(${UUID})$`, "i"))?.[1] : undefined;
export const wartaText = (template, values = {}) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
export function safeWartaLink(link) {
  if (typeof link !== "string") return false;
  if (/^\/(?![/\\])[^\\\s]*$/.test(link) || /^#[^\s]*$/.test(link)) return true;
  if (!/^https?:\/\/[^\s\\]+$/i.test(link)) return false;
  try {
    const url = new URL(link);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}
export const safeWartaImage = (link) => safeWartaLink(link) && !link.startsWith("#");
const string = (value, max = 600) => typeof value === "string" ? value.trim().slice(0, max) : "";

function cleanObject(base, input) {
  return Object.fromEntries(Object.entries(base).map(([key, initial]) => {
    const value = input?.[key];
    if (Array.isArray(initial)) return [key, initial];
    if (initial && typeof initial === "object") return [key, cleanObject(initial, value)];
    if (typeof initial === "boolean") return [key, typeof value === "boolean" ? value : initial];
    if (typeof initial === "number") return [key, Number.isInteger(value) ? Math.max(1, Math.min(24, value)) : initial];
    return [key, typeof value === "string" ? string(value) : initial];
  }));
}

export function wartaConfig(input) {
  const config = cleanObject(WARTA_DEFAULTS, input);
  if (Array.isArray(input?.blocks)) {
    const unique = new Map();
    for (const block of input.blocks) {
      if (Object.hasOwn(BLOCK_NAMES, block?.id) && !unique.has(block.id)) {
        unique.set(block.id, { id: block.id, visible: block.visible !== false });
      }
    }
    config.blocks = [...unique.values(), ...config.blocks.filter(({ id }) => !unique.has(id))];
  }
  if (Array.isArray(input?.rubricOrder)) {
    config.rubricOrder = [...new Set([...input.rubricOrder.filter((id) => RUBRIC_KEYS.includes(id)), ...RUBRIC_KEYS])];
  }
  for (const key of RUBRIC_KEYS) {
    const categories = input?.rubrics?.[key]?.categories;
    if (!Array.isArray(categories)) continue;
    const unique = new Map();
    for (const row of categories.slice(0, 40)) {
      const id = string(row?.key, 40);
      const label = string(row?.label, 60);
      if (id && label && !unique.has(id)) unique.set(id, { key: id, label });
    }
    config.rubrics[key].categories = [...unique.values()];
  }
  if (Array.isArray(input?.closing?.links)) {
    config.closing.links = input.closing.links.slice(0, 12).flatMap((row) => {
      const href = string(row?.href);
      const label = string(row?.label, 120);
      return safeWartaLink(href) && label ? [{ href, label, body: string(row?.body, 220) }] : [];
    });
  }
  if (!safeWartaLink(config.banner.href)) config.banner.href = "";
  if (!safeWartaImage(config.seo.image)) config.seo.image = "";
  if (!WARTA_MASCOTS.includes(config.masthead.mascot)) config.masthead.mascot = "";
  if (!WARTA_ILLUSTRATIONS.includes(config.search.illustration)) config.search.illustration = "";
  if (!WARTA_ILLUSTRATIONS.includes(config.agenda.emptyIllustration)) config.agenda.emptyIllustration = "";
  config.masthead.coverMode = config.masthead.coverMode === "manual" ? "manual" : "otomatis";
  config.picks.mode = config.picks.mode === "manual" ? "manual" : "otomatis";
  return config;
}

export function wartaConfigErrors(input) {
  const errors = {};
  const config = wartaConfig(input);
  if (!config.masthead.title && !config.masthead.accent) errors.masthead = "Isi judul Warta.";
  if (!config.seo.title) errors.seo = "Isi judul SEO.";
  if (input?.banner?.href && !safeWartaLink(input.banner.href)) errors.banner = "Tautan banner tidak valid.";
  if (input?.banner?.href && !config.banner.label) errors.banner = "Isi label tombol banner.";
  if (input?.seo?.image && !safeWartaImage(input.seo.image)) errors.seo = "Gunakan URL gambar atau path media situs.";
  if (Array.isArray(input?.closing?.links) && input.closing.links.some((row) => !string(row?.label) || !safeWartaLink(row?.href))) errors.closing = "Isi label dan tautan yang valid di setiap baris.";
  for (const key of RUBRIC_KEYS) {
    if (!config.rubrics[key].label) errors.rubrics = "Isi label untuk setiap rubrik.";
  }
  return errors;
}

export function categoryLabel(config, kind, key) {
  return config.rubrics[kind]?.categories.find((entry) => entry.key === key)?.label ?? key;
}

export function isBlockVisible(config, id) {
  return config.blocks.some((block) => block.id === id && block.visible);
}
