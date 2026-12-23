import type { DataScope } from '@/lib/auth';

export interface PageHelpGuide {
  title: string;
  summary: string;
  steps: readonly string[];
  rules: readonly string[];
}

export interface RoleQuickStart {
  heading: string;
  subtitle: string;
  steps: readonly string[];
}

/**
 * Konten panduan kontekstual per halaman dan peran.
 *
 * Aturan keamanan (RBAC & K17): panduan untuk `operator` / `own_assignments` hanya membahas
 * operasional lapangan dan tidak pernah menyebut istilah komersial atau finansial.
 */
export function resolvePageHelp(
  pathname: string,
  role: string,
  dataScope: DataScope,
): PageHelpGuide {
  const isOperator = role === 'operator' || dataScope === 'own_assignments';

  if (pathname.startsWith('/dashboard')) {
    if (isOperator) {
      return {
        title: 'Panduan Beranda Operator',
        summary: 'Ringkasan jadwal penugasan terdekat dan jalan pintas menuju lokasi acara.',
        steps: [
          'Periksa kartu Tugas Berikutnya untuk melihat jam mulai, waktu loading, dan lokasi acara.',
          'Ketuk tombol Arahkan Saya untuk langsung membuka rute Google Maps ke lokasi acara.',
          'Buka detail acara untuk mencentang checklist kesiapan dan memperbarui status tugas.',
        ],
        rules: [
          'Anda hanya melihat acara yang ditugaskan kepada akun Anda.',
          'Aktifkan Notifikasi Push di menu Akun Saya agar pengingat penugasan langsung muncul di HP.',
        ],
      };
    }
    if (role === 'admin_marketing') {
      return {
        title: 'Panduan Beranda Admin Marketing',
        summary: 'Pantau campaign aktif, jadwal konten, serta status pengajuan katalog paket.',
        steps: [
          'Cek agenda konten minggu ini agar jadwal publikasi tidak terlewat.',
          'Buka menu Packages untuk memperbarui deskripsi paket atau mengajukan promo baru.',
          'Pantau tab Status Pengajuan untuk melihat catatan review atau revisi dari Owner.',
        ],
        rules: [
          'Perubahan deskripsi & media paket dapat disimpan langsung; perubahan komersial dan promo perlu persetujuan Owner.',
        ],
      };
    }
    if (role === 'admin_talent_sound') {
      return {
        title: 'Panduan Beranda Admin Talent & Sound',
        summary:
          'Pusat kontrol alokasi resource, konflik jadwal, kesiapan event, dan kendala lapangan.',
        steps: [
          'Tindak lanjuti acara yang resource-nya belum lengkap atau memiliki konflik jadwal.',
          'Lengkapi data operasional event (loading, rundown, tautan Google Maps) lalu salin Brief Tim WA.',
          'Pantau foto bukti status penugasan dan selesaikan kendala yang dilaporkan Operator.',
        ],
        rules: [
          'Checklist kesiapan tugas hanya dapat dicentang oleh Operator yang ditugaskan; Anda memantau progresnya secara real-time.',
        ],
      };
    }
    if (role === 'admin_client_vendor') {
      return {
        title: 'Panduan Beranda Admin Client & Vendor',
        summary:
          'Kelola tindak lanjut inquiry, penawaran berversi, DP, booking, dan tagihan klien.',
        steps: [
          'Tindak lanjuti inquiry baru, susun Quotation dari paket Published, dan catat tautan Google Maps lokasi.',
          'Catat bukti transfer DP lalu tunggu verifikasi Owner sebelum konversi ke Booking resmi.',
          'Terbitkan Invoice dari Booking dan catat pembayaran pelunasan klien.',
        ],
        rules: [
          'Booking baru resmi terbentuk setelah DP diverifikasi oleh Owner.',
          'Jika diskon melebihi batas kebijakan, sistem otomatis meminta persetujuan Owner terlebih dahulu.',
        ],
      };
    }
    return {
      title: 'Panduan Beranda Owner',
      summary:
        'Ringkasan persetujuan tertunda, kapasitas resource, booking mendatang, dan keuangan.',
      steps: [
        'Prioritaskan kotak Perlu Tindakan: verifikasi DP, validasi transaksi, konflik jadwal, dan persetujuan paket.',
        'Gunakan Pencarian Global (Ctrl+K) untuk melompat cepat ke menu atau data apa pun.',
        'Atur kebijakan diskon, metode pembayaran, dan hak akses peran lewat menu Administrasi.',
      ],
      rules: [
        'Seluruh perubahan penting lintas pengguna tercatat otomatis pada Audit Log yang bersifat append-only.',
      ],
    };
  }

  if (pathname.startsWith('/events')) {
    if (isOperator) {
      return {
        title: 'Panduan Event Saya (Operator)',
        summary:
          'Lihat detail teknis acara, rute lokasi, checklist kesiapan, dan laporkan progres lapangan.',
        steps: [
          'Buka detail acara lalu ketuk Arahkan Saya untuk navigasi Google Maps menuju lokasi.',
          'Centang butir Checklist Kesiapan setelah perlengkapan dan sound selesai dicek.',
          'Perbarui status penugasan berurutan (On the Way → On Site → Working → Completed) disertai foto bukti langsung dari kamera.',
          'Gunakan tombol Laporkan Kendala bila ada hambatan teknis di lokasi.',
        ],
        rules: [
          'Foto bukti wajib dilampirkan setiap kali memperbarui status penugasan.',
          'Jika penugasan dicabut oleh koordinator, acara tidak lagi muncul di daftar Anda.',
        ],
      };
    }
    return {
      title: 'Panduan Event Operations',
      summary:
        'Koordinasi persiapan acara, brief tim WhatsApp, pemantauan kesiapan, dan kendala lapangan.',
      steps: [
        'Lengkapi data operasional acara (jam loading, rundown teknis, kontak lokasi, dan tautan Google Maps).',
        'Klik Salin Brief Tim WhatsApp untuk membagikan detail teknis ke grup tim.',
        'Pantau progres checklist kesiapan dan foto bukti yang diunggah Operator sebelum menaikkan status acara.',
      ],
      rules: [
        'Checklist kesiapan hanya dapat dicentang oleh Operator yang ditugaskan (mode baca untuk Owner & Admin).',
        'Brief Tim WhatsApp otomatis bebas dari data komersial agar aman dibagikan ke kru.',
      ],
    };
  }

  if (pathname.startsWith('/scheduling')) {
    if (isOperator) {
      return {
        title: 'Panduan Jadwal Saya',
        summary: 'Daftar seluruh jadwal penugasan Anda yang sedang aktif dan mendatang.',
        steps: [
          'Periksa tanggal, jam mulai, dan lokasi tiap penugasan.',
          'Klik salah satu jadwal untuk membuka detail teknis acara dan tombol Arahkan Saya.',
        ],
        rules: ['Satu Operator tidak dapat dijadwalkan pada dua acara yang waktunya bertabrakan.'],
      };
    }
    return {
      title: 'Panduan Resource & Scheduling',
      summary: 'Atur alokasi sound system, talent, crew, operator, serta pantau bentrok jadwal.',
      steps: [
        'Pilih event yang belum lengkap resource-nya lalu tambahkan alokasi sesuai kebutuhan paket.',
        'Gunakan Schedule Hold bila perlu menahan slot sementara sebelum jadwal final.',
        'Periksa tab Konflik bila ada resource yang terpakai di interval waktu bersamaan.',
      ],
      rules: ['Override konflik keras hanya dapat dilakukan oleh Owner dengan alasan tertulis.'],
    };
  }

  if (pathname.startsWith('/inquiries')) {
    return {
      title: 'Panduan Inquiry & Quotation',
      summary:
        'Catat permintaan calon klien, susun penawaran berversi, catat DP, hingga konversi ke Booking.',
      steps: [
        'Isi data klien, jadwal acara, dan tempel tautan Google Maps lokasi (opsional, harus tautan HTTPS Google Maps).',
        'Buka detail Inquiry lalu klik Buat Quotation untuk memilih paket Published, Add-on, dan Promosi.',
        'Catat bukti pembayaran DP dan tunggu verifikasi Owner, lalu klik Konversi ke Booking.',
        'Gunakan tombol Alihkan PIC di Attribution Bar bila inquiry perlu ditangani admin lain.',
      ],
      rules: [
        'Paket berstatus Draft atau Nonaktif tidak dapat dipilih untuk Quotation resmi.',
        'Konversi ke Booking terkunci sampai DP berstatus Terverifikasi oleh Owner.',
      ],
    };
  }

  if (pathname.startsWith('/bookings')) {
    return {
      title: 'Panduan Booking Resmi',
      summary:
        'Kelola komitmen acara yang sudah terkonfirmasi beserta snapshot penawaran dan jadwal ulang.',
      steps: [
        'Periksa detail acara, snapshot paket yang terkunci, dan riwayat aktivitas di bagian bawah halaman.',
        'Gunakan Salin Pesan WhatsApp untuk mengirim ringkasan ke klien atau tim.',
        'Jika jadwal berubah, gunakan fitur Jadwal Ulang dengan mencantumkan alasan agar tim langsung menerima notifikasi.',
      ],
      rules: [
        'Snapshot komersial Booking terkunci dan tidak berubah walau harga katalog diperbarui di masa depan.',
        'Data Booking historis/resmi tidak dapat dihapus permanen demi integritas audit.',
      ],
    };
  }

  if (pathname.startsWith('/packages/approvals')) {
    return {
      title: 'Panduan Persetujuan Katalog Paket',
      summary:
        role === 'owner'
          ? 'Tinjau dan putuskan pengajuan perubahan harga, komposisi paket aktif, add-on, dan promosi.'
          : 'Pantau status pengajuan katalog yang Anda kirimkan ke Owner.',
      steps:
        role === 'owner'
          ? [
              'Buka pengajuan berstatus Menunggu Review dan periksa perbandingan nilai Sebelum → Sesudah.',
              'Pilih Setujui untuk langsung menerapkan perubahan, Minta Revisi, atau Tolak (sertakan alasan).',
            ]
          : [
              'Pantau status Menunggu Review, Perlu Revisi, Disetujui, atau Ditolak.',
              'Bila status Perlu Revisi, baca catatan Owner lalu klik Ajukan Ulang setelah diperbaiki.',
            ],
      rules: [
        'Perubahan harga paket Published otomatis membuat versi baru agar transaksi lama tetap utuh.',
      ],
    };
  }

  if (pathname.startsWith('/packages')) {
    return {
      title: 'Panduan Katalog Paket, Add-on & Promosi',
      summary:
        'Kelola daftar paket layanan, layanan tambahan (Add-on), dan promo komersial berkala.',
      steps: [
        'Gunakan tab di atas (Katalog Paket, Add-on, Promosi, Persetujuan) untuk berpindah sub-modul.',
        role === 'owner'
          ? 'Buat atau perbarui paket langsung, atur status publikasi, dan tinjau pengajuan dari Admin Marketing.'
          : 'Buat Draft paket/add-on/promo baru, ubah deskripsi pemasaran langsung, dan ajukan perubahan harga ke Owner.',
      ],
      rules: [
        'Hanya paket berstatus Published yang dapat digunakan dalam penawaran (Quotation) kepada klien.',
      ],
    };
  }

  if (pathname.startsWith('/marketing')) {
    return {
      title: 'Panduan Marketing & Kalender Konten',
      summary: 'Rencanakan campaign promosi, ide konten, dan jadwal publikasi media sosial.',
      steps: [
        'Buat Campaign terlebih dahulu untuk mengelompokkan aktivitas promosi.',
        'Catat ide konten di tab Ide Konten lalu jadwalkan tanggal tayangnya di Kalender Konten.',
      ],
      rules: ['Seluruh perubahan tercatat atribusi pembuat dan pengubah terakhir untuk kerja tim.'],
    };
  }

  if (
    pathname.startsWith('/invoices') ||
    pathname.startsWith('/down-payments') ||
    pathname.startsWith('/payments') ||
    pathname.startsWith('/transactions') ||
    pathname.startsWith('/reports') ||
    pathname.startsWith('/honor-recap')
  ) {
    return {
      title: 'Panduan Keuangan, Invoice & Laporan',
      summary:
        'Catat arus dana masuk/keluar, validasi pembayaran, rekap honor, dan ekspor laporan.',
      steps: [
        'Admin mencatat DP, pelunasan, atau biaya operasional beserta bukti transfer.',
        'Owner memvalidasi transaksi atau meminta koreksi bila nominal/bukti belum sesuai.',
        'Gunakan filter periode di Financial Reports untuk memantau realisasi dan mengunduh CSV.',
      ],
      rules: [
        'Unggah bukti pembayaran bukan berarti dana otomatis tervalidasi — validasi final dilakukan Owner.',
        'Transaksi yang sudah tercatat tidak dihapus permanen; gunakan koreksi atau void beralasan.',
      ],
    };
  }

  if (pathname.startsWith('/clients') || pathname.startsWith('/vendors')) {
    return {
      title: 'Panduan Master Klien & Vendor',
      summary:
        'Simpan data kontak klien dan mitra vendor yang terhubung ke inquiry, booking, dan pemakaian vendor.',
      steps: [
        'Gunakan tombol Tambah untuk mendaftarkan klien atau vendor baru beserta nomor WhatsApp aktif.',
        'Buka halaman detail untuk melihat riwayat transaksi terkait dan Riwayat Aktivitas perubahan data.',
      ],
      rules: [
        'Data master dikelola bersama (Shared Data): gunakan Arsipkan alih-alih menghapus agar histori tetap aman.',
      ],
    };
  }

  if (pathname.startsWith('/notifications')) {
    return {
      title: 'Panduan Pusat Notifikasi',
      summary: 'Semua pembaruan penting lintas tim yang relevan dengan tugas dan peran Anda.',
      steps: [
        'Gunakan filter Belum Dibaca atau filter Modul untuk menemukan notifikasi tertentu.',
        'Klik salah satu notifikasi untuk langsung menuju halaman detail yang terkait.',
        'Aktifkan Notifikasi Push di Akun Saya agar notifikasi muncul langsung di perangkat walau browser ditutup.',
      ],
      rules: ['Demi keamanan, notifikasi tidak pernah menampilkan nominal uang.'],
    };
  }

  if (pathname.startsWith('/akun')) {
    return {
      title: 'Panduan Akun Saya',
      summary:
        'Atur keamanan kata sandi, tema tampilan, panduan Help Me, notifikasi push perangkat, dan sesi aktif.',
      steps: [
        'Ganti kata sandi secara berkala untuk menjaga keamanan akun.',
        'Aktifkan Notifikasi Push Perangkat agar pemberitahuan penting langsung masuk ke HP/Desktop.',
        'Matikan atau hidupkan kembali tombol Panduan Pengguna (Help Me) kapan saja di kartu Preferensi Bantuan.',
      ],
      rules: [
        'Saat Anda menekan Keluar, sesi dan langganan notifikasi push pada perangkat ini dicabut otomatis.',
      ],
    };
  }

  return {
    title: 'Panduan Pengguna Arikent ERP',
    summary:
      'Gunakan panduan ini untuk memahami navigasi dan aturan kerja di halaman yang sedang dibuka.',
    steps: [
      'Gunakan bilah pencarian atas (atau tekan Ctrl+K) untuk berpindah cepat ke menu dan data berizin.',
      'Periksa ikon lonceng di kanan atas untuk melihat notifikasi tugas yang memerlukan perhatian.',
      'Kelola preferensi tema, notifikasi push, dan panduan Help Me di menu Akun Saya.',
    ],
    rules: ['Menu dan data yang tampil selalu mengikuti hak akses peran Anda.'],
  };
}

/** Ringkasan 3 langkah cepat di Beranda saat Help Me aktif. */
export function getRoleQuickStart(role: string, dataScope: DataScope): RoleQuickStart {
  const isOperator = role === 'operator' || dataScope === 'own_assignments';
  if (isOperator) {
    return {
      heading: 'Selamat datang! Panduan cepat Operator',
      subtitle: 'Semua tugas lapangan Anda terpusat di Beranda, Jadwal Saya, dan Event Saya.',
      steps: [
        'Tap Arahkan Saya pada kartu tugas untuk langsung membuka rute Google Maps.',
        'Buka detail Event Saya untuk mencentang Checklist Kesiapan perlengkapan.',
        'Perbarui status penugasan (On the Way → Completed) dengan foto bukti dari kamera HP.',
      ],
    };
  }
  if (role === 'admin_client_vendor') {
    return {
      heading: 'Panduan cepat Admin Client & Vendor',
      subtitle: 'Alur utama pengelolaan klien dari penawaran hingga pembayaran.',
      steps: [
        'Buat Inquiry baru + tempel tautan Google Maps lokasi acara.',
        'Susun Quotation berversi dari paket Published, lalu catat bukti DP untuk diverifikasi Owner.',
        'Setelah DP terverifikasi, konversi ke Booking resmi dan terbitkan Invoice.',
      ],
    };
  }
  if (role === 'admin_talent_sound') {
    return {
      heading: 'Panduan cepat Admin Talent & Sound',
      subtitle: 'Alur koordinasi resource, jadwal, dan kesiapan operasional acara.',
      steps: [
        'Alokasikan sound system, talent, crew, dan operator di menu Scheduling (pantau konflik).',
        'Lengkapi data operasional event & tautan Google Maps, lalu salin Brief Tim WhatsApp.',
        'Pantau progres checklist kesiapan & foto bukti status yang dikirim Operator lapangan.',
      ],
    };
  }
  if (role === 'admin_marketing') {
    return {
      heading: 'Panduan cepat Admin Marketing',
      subtitle: 'Kelola katalog pemasaran, promosi berkala, dan kalender konten.',
      steps: [
        'Ubah deskripsi paket Published langsung, atau buat Draft paket/add-on/promo baru.',
        'Ajukan perubahan harga/promo ke Owner dan pantau hasilnya di Status Pengajuan.',
        'Susun campaign, ide konten, dan jadwal tayang di menu Marketing.',
      ],
    };
  }
  return {
    heading: 'Panduan cepat Owner',
    subtitle: 'Pantau operasional lintas divisi dan keputusan persetujuan dari satu layar.',
    steps: [
      'Cek kotak Perlu Tindakan untuk verifikasi DP, validasi transaksi, dan approval katalog paket.',
      'Tekan Ctrl+K kapan saja untuk pencarian cepat lintas modul.',
      'Atur kebijakan diskon, metode pembayaran, dan hak akses peran di menu Administrasi.',
    ],
  };
}
