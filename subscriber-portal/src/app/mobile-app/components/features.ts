// Nama fitur sama dengan modules/mobile_app/schemas.py di backend.
export const FEATURES = [
  { id: 'attendance', title: 'Absensi', desc: 'Absen masuk, pulang, istirahat, riwayat, dan pengajuan titik absen.' },
  { id: 'leave', title: 'Cuti', desc: 'Pengajuan cuti dan sisa kuota cuti.' },
  { id: 'permit', title: 'Ijin', desc: 'Pengajuan ijin.' },
  { id: 'shift', title: 'Shift', desc: 'Jadwal shift dan tukar shift.' },
  { id: 'kpi', title: 'KPI', desc: 'Ringkasan kehadiran dan kinerja pribadi.' },
  { id: 'announcements', title: 'Pengumuman', desc: 'Pengumuman perusahaan di beranda aplikasi.' },
  { id: 'approval', title: 'Persetujuan', desc: 'Menyetujui atau menolak cuti dan ijin bawahan menurut bagan organisasi.' },
];

/** Dasar aplikasi: selalu terbuka untuk semua kunci (ALWAYS_OPEN_PATHS di anvieo-api). */
export const LOCKED_FEATURES = [
  { id: 'auth', title: 'Login & aktivasi', desc: 'Masuk, keluar, aktivasi akun, dan ganti password.' },
  { id: 'face', title: 'Wajah', desc: 'Pendaftaran dan pencocokan wajah.' },
  { id: 'profile', title: 'Profil & notifikasi', desc: 'Data diri, foto profil, dan pemberitahuan.' },
];
