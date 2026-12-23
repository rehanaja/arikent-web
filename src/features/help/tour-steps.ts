import type { DataScope } from '@/lib/auth';

export interface SpotlightTourStep {
  id: string;
  /**
   * Daftar selector CSS berurutan; sistem otomatis memilih elemen pertama yang tampil
   * di layar (Desktop atau Mobile). Bila tidak ada yang tampil, kartu ditampilkan di tengah layar.
   */
  targetSelectors: readonly string[];
  title: string;
  description: string;
  tip?: string;
}

/**
 * Langkah-langkah Interactive Spotlight Tour per peran.
 * Patuh RBAC & K17: untuk `operator` / `own_assignments` tidak pernah menyebut istilah
 * komersial maupun finansial.
 */
export function getTourSteps(role: string, dataScope: DataScope): readonly SpotlightTourStep[] {
  const isOperator = role === 'operator' || dataScope === 'own_assignments';

  const navStep: SpotlightTourStep = isOperator
    ? {
        id: 'nav',
        targetSelectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
        title: 'Menu Navigasi Operator',
        description:
          'Akses cepat ke Beranda, Jadwal Saya, dan Event Saya. Seluruh menu sudah disaring khusus untuk tugas lapangan Anda.',
        tip: 'Di layar HP, gunakan bilah navigasi di bagian bawah layar.',
      }
    : role === 'admin_marketing'
      ? {
          id: 'nav',
          targetSelectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
          title: 'Menu Navigasi Marketing',
          description:
            'Pindah cepat antara Beranda, Katalog Packages (paket, add-on, promosi, pengajuan), serta modul Marketing & Kalender Konten.',
        }
      : role === 'admin_talent_sound'
        ? {
            id: 'nav',
            targetSelectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
            title: 'Menu Navigasi Talent & Sound',
            description:
              'Kelola data Talent, Sound System, Resource & Scheduling, serta koordinasi Event Operations dari satu bilah menu.',
          }
        : role === 'admin_client_vendor'
          ? {
              id: 'nav',
              targetSelectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
              title: 'Menu Navigasi Client & Vendor',
              description:
                'Kelola Klien, Vendor, Inquiry & Quotation, Booking resmi, Invoice, hingga pencatatan pembayaran pelanggan.',
            }
          : {
              id: 'nav',
              targetSelectors: ['[data-tour="sidebar-nav"]', '[data-tour="mobile-nav"]'],
              title: 'Menu Navigasi Arikent ERP',
              description:
                'Sebagai Owner, Anda dapat memantau seluruh modul mulai dari CRM, Booking, Scheduling, Operasional, Katalog Paket, Keuangan, hingga Administrasi.',
            };

  const workspaceStep: SpotlightTourStep = isOperator
    ? {
        id: 'workspace',
        targetSelectors: ['#konten'],
        title: 'Area Kerja Lapangan',
        description:
          'Di sini tampil kartu Tugas Berikutnya, tombol Arahkan Saya ke Google Maps, Checklist Kesiapan, dan pembaruan status disertai foto bukti.',
        tip: 'Hanya Operator yang ditugaskan yang dapat mencentang butir Checklist Kesiapan.',
      }
    : role === 'admin_marketing'
      ? {
          id: 'workspace',
          targetSelectors: ['#konten'],
          title: 'Area Kerja & Pengajuan',
          description:
            'Kelola agenda konten minggu ini, ubah deskripsi paket Published secara langsung, atau ajukan perubahan harga/promo ke Owner.',
        }
      : role === 'admin_talent_sound'
        ? {
            id: 'workspace',
            targetSelectors: ['#konten'],
            title: 'Area Kerja Operasional & Resource',
            description:
              'Pantau event dengan resource belum lengkap, deteksi bentrok jadwal, salin Brief Tim WhatsApp, dan pantau progres checklist Operator.',
          }
        : role === 'admin_client_vendor'
          ? {
              id: 'workspace',
              targetSelectors: ['#konten'],
              title: 'Area Kerja Penawaran & Booking',
              description:
                'Susun Quotation berversi dari paket Published, catat bukti transfer DP untuk diverifikasi Owner, lalu konversi menjadi Booking resmi.',
            }
          : {
              id: 'workspace',
              targetSelectors: ['#konten'],
              title: 'Area Kerja & Antrean Persetujuan',
              description:
                'Prioritaskan kotak Perlu Tindakan untuk verifikasi DP, validasi transaksi keuangan, konflik jadwal, dan persetujuan perubahan katalog paket.',
            };

  const searchStep: SpotlightTourStep = isOperator
    ? {
        id: 'search',
        targetSelectors: ['[data-tour="global-search"]'],
        title: 'Pencarian Cepat (Ctrl+K)',
        description:
          'Ketuk ikon kaca pembesar ini (atau tekan Ctrl+K di komputer) untuk langsung menemukan acara atau jadwal penugasan Anda.',
      }
    : {
        id: 'search',
        targetSelectors: ['[data-tour="global-search"]'],
        title: 'Pencarian Global (Ctrl+K)',
        description:
          'Ketuk ikon ini atau tekan Ctrl+K kapan saja untuk melompat cepat ke menu maupun data yang diizinkan sesuai peran Anda.',
      };

  const notificationStep: SpotlightTourStep = {
    id: 'notifications',
    targetSelectors: ['[data-tour="notification-bell"]'],
    title: 'Notifikasi Real-Time',
    description: isOperator
      ? 'Lonceng ini menampilkan pemberitahuan penugasan baru atau perubahan jadwal acara Anda. Ketuk item untuk langsung membuka detailnya.'
      : 'Lonceng ini menampilkan pembaruan lintas tim, pengajuan persetujuan, dan perubahan status yang relevan dengan peran Anda.',
    tip: 'Aktifkan Notifikasi Push di menu Akun Saya agar pengingat muncul langsung di perangkat.',
  };

  const helpStep: SpotlightTourStep = {
    id: 'help',
    targetSelectors: ['[data-tour="help-button"]'],
    title: 'Tombol Bantuan Kontekstual (Help Me)',
    description:
      'Kapan pun butuh panduan di halaman mana saja, ketuk ikon tanda tanya (?) ini untuk melihat langkah cepat, aturan penting, atau memutar ulang tur ini.',
  };

  const accountStep: SpotlightTourStep = {
    id: 'account',
    targetSelectors: ['[data-tour="user-menu"]'],
    title: 'Akun Saya, PWA & Pengaturan Help Me',
    description:
      'Buka menu ini untuk masuk ke Akun Saya (ubah kata sandi, aktifkan Notifikasi Push, matikan/hidupkan Help Me) atau pasang aplikasi ke Layar Utama (PWA).',
  };

  return [navStep, workspaceStep, searchStep, notificationStep, helpStep, accountStep];
}
