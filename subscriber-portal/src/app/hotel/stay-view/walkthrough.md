# Walkthrough: Strategic Enterprise Hotel PMS Tape Chart & Stay View

Telah selesai diimplementasikan 10 fitur strategis enterprise PMS (*Property Management System*) kelas dunia pada modul Stay View (`/hotel/stay-view`) untuk meningkatkan efisiensi operasional staf front desk dan manajemen reservasi kamar hotel.

---

## 1. Daftar Fitur Strategis yang Telah Diterapkan

### 1. Drag-and-Drop Room Move (Pemindahan Kamar Interaktif)
- Reservasi dapat langsung di-drag dari satu kamar ke kamar lain, atau digeser tanggalnya pada timeline.
- **Pendeteksi Tabrakan (*Collision Detection*)**: Mencegah penempatan jika kamar target sudah terisi tamu lain pada periode tersebut, dengan notifikasi peringatan (*warn toast*).
- **Optimistic UI & API Update**: State timeline langsung diperbarui secara halus dan otomatis memanggil endpoint API perpindahan kamar `/hotel/front-desk/room-move`.
- Blok yang sedang di-drag menampilkan opacity 0.45 (`.bookingBlockDragging`), dan sel target menampilkan highlight drop (`.slotCellDropTarget`).

### 2. Handle Resize Panjang Menginap (Stay Duration Resizer)
- Ujung kiri (`.resizeHandleLeft`) dan kanan (`.resizeHandleRight`) pada setiap blok reservasi dilengkapi tuas resize (+/- 1 malam).
- Staf dapat memperpanjang (*extend stay*) atau memendekkan masa inap tamu dalam 1 klik tanpa harus membuka form edit penuh.

### 3. Seleksi Rentang Sel Kosong (Multi-Day Empty Slot Range Drag)
- Staf dapat melakukan klik-dan-drag melintasi beberapa slot/hari kosong pada baris kamar.
- Selama drag, sel yang dipilih di-highlight dengan latar biru lembut (`.slotCellDragSelecting`).
- Saat mouse dilepas, sistem otomatis membuka wizard **Walk-In Check-In** dengan nomor kamar dan tanggal *Check-in* & *Check-out* yang sudah otomatis terisi sesuai rentang yang dipilih.

### 4. Floating Custom Context Menu (Klik Kanan Cepat)
- Klik kanan pada blok reservasi memunculkan menu konteks kustom modern:
  - **Fast Check-In**: Ubah status tamu menjadi In-House dalam 1 klik.
  - **Fast Check-Out**: Selesaikan masa inap tamu dan otomatis tandai kamar menjadi *Dirty* (Housekeeping).
  - **Kunci Alokasi Kamar (Lock Room Move)**: Cegah pemindahan kamar secara tidak sengaja.
  - **Sorot di Timeline (Locate)**: Menyorot posisi reservasi dengan animasi pulse glow.
  - **Lihat Folio & Tagihan**: Buka rincian invoice dan deposit tamu.
  - **Cetak Kartu Registrasi**: Siapkan lembar cetak formulir pendaftaran tamu.
  - **Kirim WhatsApp Konfirmasi**: Membuka WhatsApp Web dengan template pesan konfirmasi siap kirim.

### 5. Payment Status Strip (Strip Indikator Pembayaran)
- Garis indikator 3px di bagian bawah setiap kartu reservasi untuk visibilitas instan kasir:
  - **Hijau (`.paymentStripPaid`)**: Lunas (*Paid* - deposit $\ge$ total tagihan).
  - **Kuning Amber (`.paymentStripPartial`)**: Pembayaran sebagian (*Partial*).
  - **Merah (`.paymentStripUnpaid`)**: Belum ada pembayaran (*Unpaid*).
  - **Ungu (`.paymentStripCityLedger`)**: Tagihan perusahaan / *City Ledger* / Corporate billing.

### 6. Booking Channel Badges (Label Saluran Reservasi)
- Micro-badge penanda sumber reservasi pada setiap kartu:
  - **Direct**: Tamu langsung hotel.
  - **Walk-In**: Tamu walk-in di resepsionis.
  - **Traveloka**: OTA Traveloka.
  - **Booking.com**: OTA Booking.com.
  - **Agoda**: OTA Agoda.
  - **Corporate**: Perusahaan / B2B.

### 7. Unassigned Reservations Bottom Drawer (Laci Reservasi Belum Dapat Kamar)
- Laci collapsible di bagian bawah layar yang menampilkan reservasi yang belum dialokasikan ke nomor kamar.
- Dilengkapi tombol melayang (*floating toggle button*) di bagian tengah bawah.
- Mendukung fitur **Auto-Assign 1-Klik** untuk mencarikan kamar kosong yang sesuai secara otomatis.
- Kartu unassigned juga dapat langsung di-drag dari laci ke baris kamar manapun di tape chart.

### 8. Room Assignment Lock (Penguncian Alokasi Kamar)
- Tamu dengan permintaan khusus kamar tertentu (misal: VIP atau connecting room) dapat dikunci.
- Menampilkan ikon gembok oranye (`.lockBadge`).
- Reservasi yang terkunci tidak dapat digeser atau di-drag, melindungi dari kelalaian staf front office. Kunci dapat dibuka kapan saja melalui klik kanan menu konteks.

### 9. Pencarian & Navigasi Cepat (Locate Guest & Auto-Scroll)
- Tombol **"Hari Ini"** otomatis melakukan smooth-scroll pada tabel timeline horizontal langsung ke kolom hari ini.
- Input pencarian di subbar dilengkapi tombol bidik (**Locate / Crosshair**). Mengklik tombol ini langsung meluncur ke posisi kamar dan tanggal tamu di timeline serta memberikan efek kilau berdenyut (**Search Match Pulse Glow**).

### 10. Metrik Okupansi Lanjutan (Due-In & Due-Out)
- Baris okupansi harian di bagian bawah tabel kini menampilkan tag indikator kedatangan dan keberangkatan:
  - **In: X**: Jumlah tamu yang dijadwalkan *check-in* pada hari tersebut.
  - **Out: Y**: Jumlah tamu yang dijadwalkan *check-out* pada hari tersebut.

---

## 2. Validasi & Pengujian

1. **TypeScript Typecheck**:
   ```bash
   npx tsc --noEmit
   # Exit code 0 (Zero errors)
   ```
2. **Next.js Dev Server**:
   ```bash
   curl -sI http://localhost:3000/hotel/stay-view
   # HTTP/1.1 200 OK
   ```
3. **Kepatuhan Desain & Tema**:
   - 100% Dark & Light mode compliant menggunakan token CSS Anvieo ERP standard (`--surface`, `--border`, `--brand`, dll).
