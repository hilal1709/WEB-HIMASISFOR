export const ADMIN_MODULE_GROUPS = [
  {
    title: 'Layanan dan pendaftaran',
    items: [
      { href: '/admin/layanan-akademik', label: 'CMS Layanan Akademik' },
      { href: '/admin/layanan', label: 'Kotak Masuk Layanan' },
      { href: '/admin/faq', label: 'CMS FAQ' },
      { href: '/admin/kontak', label: 'CMS Kontak' },
      { href: '/admin/bootcamp', label: 'CMS Bootcamp & Course' },
      { href: '/admin/course-registrations', label: 'Pendaftar Bootcamp & Course' },
      { href: '/admin/beasiswa', label: 'CMS Beasiswa' },
      { href: '/admin/scholarship-applications', label: 'Pendaftar Beasiswa' },
    ],
  },
  {
    title: 'Akademik',
    items: [
      { href: '/admin/jalur-kelulusan', label: 'CMS Jalur Kelulusan' },
      { href: '/admin/regulasi-akademik', label: 'CMS Regulasi Akademik' },
      { href: '/admin/magang', label: 'CMS Magang' },
      { href: '/admin/konversi-sks', label: 'CMS Konversi SKS' },
      { href: '/admin/program-kelas', label: 'Papan Jadwal Program Kelas' },
      { href: '/admin/kurikulum', label: 'Kartografer Kurikulum' },
    ],
  },
  {
    title: 'Profil dan publikasi',
    items: [
      { href: '/admin/home', label: 'Studio Beranda' },
      { href: '/admin/bidang-keahlian', label: 'Konsol Bidang Keahlian' },
      { href: '/admin/sambutan', label: 'Meja Sambutan Kaprodi' },
      { href: '/admin/visi-misi', label: 'Ruang Kompas Visi & Misi' },
      { href: '/admin/struktur', label: 'Studio Bagan Struktur' },
      { href: '/admin/profil-lulusan', label: 'Galeri Wisuda Profil Lulusan' },
      { href: '/admin/dosen', label: 'Ruang Dosen' },
      { href: '/admin/warta', label: 'Warta (Berita & Agenda)' },
      { href: '/admin/prestasi', label: 'Ruang Kurator Prestasi' },
    ],
  },
]

export const ADMIN_MODULES = ADMIN_MODULE_GROUPS.flatMap((group) => group.items)
