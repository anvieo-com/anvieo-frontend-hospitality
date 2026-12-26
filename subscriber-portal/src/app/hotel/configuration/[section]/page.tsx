'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Building2, Layers, DollarSign, Calendar, Settings, Coffee, 
  Sliders, Plus, Minus, Search, Edit2, Trash2, Save, RefreshCw, 
  ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, AlertTriangle, Maximize2, 
  Shuffle, Package, Shield, UserCheck, KeyRound, Printer, 
  Bell, FileText, Globe, Truck, Lock, Palette, Cpu, Wifi, Tv,
  Star, MapPin, Phone, Mail, Clock, Utensils, X,
  Check, Compass, Award, MoreHorizontal, Download, ChevronDown
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { loadHotelIdentity } from '@/lib/hotelIdentity';
import { cookieHelper } from '@/lib/cookieHelper';

// Reusable PMS Stepper Component for Sort Key and numeric order counters
const StepperInput = ({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  disabled = false,
  ariaLabel = 'Sort Key Stepper'
}: {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  ariaLabel?: string;
}) => {
  const v = Number(value) || 0;
  return (
    <div className="erp-stepper" style={{ opacity: disabled ? 0.6 : 1 }}>
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-dec"
        disabled={disabled || v <= min}
        onClick={() => onChange(Math.max(min, v - step))}
        title="Kurangi nilai (-)"
        aria-label="Kurangi nilai"
      >
        <Minus size={13} strokeWidth={2.5} />
      </button>
      <input
        type="number"
        className="erp-stepper-input"
        value={isNaN(v) ? min : v}
        onChange={e => {
          const n = parseInt(e.target.value, 10);
          onChange(isNaN(n) ? min : Math.max(min, Math.min(max, n)));
        }}
        disabled={disabled}
        aria-label={ariaLabel}
      />
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-inc"
        disabled={disabled || v >= max}
        onClick={() => onChange(Math.min(max, v + step))}
        title="Tambah nilai (+)"
        aria-label="Tambah nilai"
      >
        <Plus size={13} strokeWidth={2.5} />
      </button>
    </div>
  );
};

const HOSPITALITY_TYPES = [
  { value: 'hotel', label: 'Hotel (Boutique / City / Business Hotel)' },
  { value: 'resort', label: 'Resort & Spa (Luxury Tropical Resort)' },
  { value: 'villa', label: 'Villa (Private Pool Villa Complex)' },
  { value: 'apartemen', label: 'Apartemen & Condotel (Serviced Residence)' },
  { value: 'resto', label: 'Restoran & Cafe (Dining / Beach Club / Lounge)' },
  { value: 'glamping', label: 'Glamping & Eco Tourism' },
];

// Section Metadata Lookup for Headers & Breadcrumbs
const SECTION_META: Record<string, { title: string; category: string; desc: string; icon: any }> = {
  // Property Setup
  'property-info': { title: 'Property Information', category: 'Property Setup', desc: 'Profil hotel, izin TDUP, koordinat GPS, dan standar operasional properti', icon: Building2 },
  'towers': { title: 'Tower / Gedung Master', category: 'Property Setup', desc: 'Master data tower, gedung, wing, cluster, dan blocking area properti', icon: Building2 },
  'floors': { title: 'Floor Management', category: 'Property Setup', desc: 'Master data lantai, pembagian zona wing, dan urutan vertikal gedung', icon: Layers },
  'room-operation': { title: 'Room Operation & Canvasing', category: 'Property Setup', desc: 'Peta visual denah kamar tiap lantai, tata letak fasilitas, dan koordinat koridor', icon: Maximize2 },
  'floor-plan-elements': { title: 'Master Elemen Denah', category: 'Property Setup', desc: 'Katalog master elemen denah arsitektur, fasilitas publik, navigasi & lanskap properti', icon: Compass },
  'tariffs': { title: 'Define Tariff', category: 'Tariff Operation', desc: 'Pengaturan tarif dasar linear (berdasarkan jumlah pax) dan non-linear', icon: DollarSign },
  'linear-tariff': { title: 'Linear Rate Type Configuration', category: 'Tariff Operation', desc: 'Tarif linear berdasarkan okupansi orang (Single, Double, Triple Occupancy)', icon: DollarSign },
  'nonlinear-tariff': { title: 'Non-Linear Rate Type Configuration', category: 'Tariff Operation', desc: 'Algoritma dinamis kenaikan harga berdasarkan yield & musim okupansi', icon: DollarSign },
  'season-types': { title: 'Season Types', category: 'Tarif & Pajak', desc: 'Klasifikasi tipe musim (Peak, High, Regular, Low Season)', icon: Calendar },
  'seasons': { title: 'Seasons', category: 'Tarif & Pajak', desc: 'Periode musim & penyesuaian tarif kamar', icon: Calendar },
  'national-holidays': { title: 'National Holidays (Libur Nasional)', category: 'Source/Season', desc: 'Master kalender libur nasional Indonesia, cuti bersama SKB 3 menteri, sinkronisasi API, dan penanda FO Season', icon: Calendar },
  'business-sources': { title: 'Business Source & OTA', category: 'Source/Season', desc: 'Saluran pemesanan online travel agent (OTA), walk-in, dan komisi agen', icon: Globe },
  'amenities': { title: 'Room Amenities', category: 'Others', desc: 'Master fasilitas kamar, kelengkapan elektronik, dan amenities kamar mandi', icon: Coffee },
  'room-owners': { title: 'Room Owner & Non-Rental', category: 'Others', desc: 'Kepemilikan unit kamar condotel dan pengelolaan objek non-rental', icon: Shield },

  // Configuration Tab
  'tax-info': { title: 'Tax Information', category: 'Configuration Tab', desc: 'Pengaturan Pajak Daerah (PB1 / PHR 10%) dan Service Charge (5%)', icon: DollarSign },
  'exchange-rates': { title: 'Exchange Rate', category: 'Configuration Tab', desc: 'Kurs valuta asing harian untuk settlement folio tamu internasional', icon: DollarSign },
  'settlement-types': { title: 'Settlement Type', category: 'Configuration Tab', desc: 'Metode pembayaran kasir folio: Tunai, EDC Kartu, QRIS, dan City Ledger', icon: DollarSign },
  'extra-charges': { title: 'Extra Charges', category: 'Configuration Tab', desc: 'Master tarif incidental: Laundry, Extra Bed, Airport Transport, F&B Service', icon: Package },
  'packages': { title: 'Package Management', category: 'Configuration Tab', desc: 'Paket bundling kamar, sarapan, makan malam romantis, dan spa resort', icon: Package },
  'deposits': { title: 'Deposit Policy', category: 'Configuration Tab', desc: 'Aturan uang jaminan kunci tunai & pre-otorisasi hold kartu kredit', icon: Package },
  'dnr-reasons': { title: 'DNR (Do Not Rent) Reason', category: 'Configuration Tab', desc: 'Kategori alasan penolakan sewa & blacklist tamu bermasalah', icon: AlertCircle },
  'room-status-colors': { title: 'Room Status Color', category: 'Configuration Tab', desc: 'Standarisasi warna visual status kamar pada Front Desk Rack & Tape Chart', icon: Palette },
  'identity-types': { title: 'Identity Types', category: 'Configuration Tab', desc: 'Jenis kartu identitas resmi yang diwajibkan saat registrasi check-in', icon: Shield },
  'followup-types': { title: 'Follow-up Types', category: 'Configuration Tab', desc: 'Kategori tindak lanjut layanan: Komplain tamu, permintaan khusus, maintenance', icon: Bell },
  'grm-master': { title: 'GRM Master', category: 'Configuration Tab', desc: 'Guest Relations Management: Tingkatan VIP dan preferensi personal tamu', icon: UserCheck },
  'revenue-breakdown': { title: 'Revenue Break Down', category: 'Configuration Tab', desc: 'Pemetaan pos pendapatan perhotelan ke Chart of Accounts (COA GL Akuntansi)', icon: DollarSign },
  'meal-plans': { title: 'Meal Plan', category: 'Configuration Tab', desc: 'Paket makan internasional: Room Only (EP), Bed & Breakfast (CP), Half Board (MAP), Full Board (AP)', icon: Coffee },

  // Miscellaneous Tab - Account Management
  'remerge-pay-rec': { title: 'Account Type', category: 'Account Management', desc: 'Master data klasifikasi City Ledger Types dan akun direct billing rekanan', icon: DollarSign },
  'accounts': { title: 'Account Master', category: 'Account Management', desc: 'Daftar buku rekening bank dan kas operasional front desk', icon: DollarSign },
  'marketplace': { title: 'Market Place Channels', category: 'Miscellaneous Tab', desc: 'Konfigurasi integrasi pasar saluran distribusi penjualan kamar', icon: Globe },
  'transport-mode': { title: 'Transport Mode', category: 'Miscellaneous Tab', desc: 'Jenis armada kendaraan hotel (Van, Alphard, Bus Shuttle)', icon: Truck },
  'transport-names': { title: 'Transport Name', category: 'Miscellaneous Tab', desc: 'Daftar nomor polisi & nama kendaraan antar jemput tamu', icon: Truck },
  'transport-stations': { title: 'Transport Stations', category: 'Miscellaneous Tab', desc: 'Titik penjemputan: Bandara Ngurah Rai, Stasiun, Pelabuhan, Destinasi Wisata', icon: Truck },
  'transport-schedules': { title: 'Transport Schedule', category: 'Miscellaneous Tab', desc: 'Jadwal rutin shuttle keberangkatan dan kepulangan tamu', icon: ClockIcon },
  'cash-drawer': { title: 'Cash Drawer Setup', category: 'Miscellaneous Tab', desc: 'Konfigurasi laci kasir kas front office dan rekonsiliasi shift', icon: Lock },
  'non-rental-objects': { title: 'Non Rental Object', category: 'Miscellaneous Tab', desc: 'Aset fasilitas hotel yang tidak disewakan (Gudang, Kolam, Kantor FO)', icon: Building2 },
  'import-language': { title: 'Import Language', category: 'Miscellaneous Tab', desc: 'Impor file kamus lokalisasi bahasa sistem', icon: Globe },
  'export-language': { title: 'Export Language', category: 'Miscellaneous Tab', desc: 'Ekspor data bahasa dan istilah operasional', icon: Globe },
  'master-languages': { title: 'Master & Other Languages', category: 'Miscellaneous Tab', desc: 'Pengaturan multi-bahasa sistem (Bahasa Indonesia, English, Mandarin)', icon: Globe },
  'export-master': { title: 'Export Master Data', category: 'Miscellaneous Tab', desc: 'Cadangkan master data perhotelan ke format berkas Excel/JSON', icon: Globe },

  // Configuration Option
  'opt-report': { title: 'Report Settings', category: 'Configuration Option', desc: 'Tata letak header, margin, dan format laporan manajerial', icon: FileText },
  'opt-invoice': { title: 'Invoice Settings', category: 'Configuration Option', desc: 'Format penomoran invoice tamu, catatan kaki, dan logo cetak', icon: Printer },
  'opt-image': { title: 'Image Settings', category: 'Configuration Option', desc: 'Resolusi gambar kamar, kompresi foto paspor, dan logo hotel', icon: FileText },
  'opt-night-audit': { title: 'Night Audit Settings', category: 'Configuration Option', desc: 'Jam otomatisasi proses tutup buku harian dan posting biaya sewa', icon: ClockIcon },
  'opt-rent-option': { title: 'Rent Option', category: 'Configuration Option', desc: 'Aturan sewa harian, sewa per jam (day-use), dan minimum masa menginap', icon: Sliders },
  'opt-checkin-checkout': { title: 'Check In/Out Time Settings', category: 'Configuration Option', desc: 'Waktu resmi check-in (14:00) dan check-out (12:00) beserta aturan late checkout', icon: ClockIcon },
  'opt-checkpoint': { title: 'Check Point Setting', category: 'Configuration Option', desc: 'Validasi kepatuhan kasir sebelum memproses pelepasan folio', icon: Sliders },
  'opt-weekend': { title: 'Weekend Setting', category: 'Configuration Option', desc: 'Penetapan hari akhir pekan (Jumat-Sabtu) dan persentase surcharge tarif', icon: Calendar },
  'opt-identity-setting': { title: 'Identity Setting', category: 'Configuration Option', desc: 'Validasi wajib isi nomor KTP/Paspor sebelum tamu dapat check-in', icon: Shield },
  'opt-credit-limit': { title: 'Extra Charge Credit Limit', category: 'Configuration Option', desc: 'Batas plafon kredit incidental kamar sebelum kasir meminta deposit tambahan', icon: DollarSign },
  'opt-meal-plan': { title: 'Meal Plan Setting', category: 'Configuration Option', desc: 'Integrasi kupon sarapan tamu in-house ke sistem POS restoran', icon: Coffee },
  'opt-mandatory-checkin': { title: 'Mandatory Checkin Setting', category: 'Configuration Option', desc: 'Data wajib tamu (Email, No HP, Alamat) saat proses reservasi', icon: Sliders },
  'opt-purge-guest-data': { title: 'Purge Guest Data Setting', category: 'Configuration Option', desc: 'Kebijakan retensi dan pembersihan data riwayat tamu lama', icon: Sliders },
  'opt-allowance': { title: 'Allowance Setting', category: 'Configuration Option', desc: 'Batas diskon dan potongan harga maksimal yang dapat diberikan staf FO', icon: DollarSign },
  'opt-city-ledger-mandatory': { title: 'City Ledger Mandatory Settings', category: 'Configuration Option', desc: 'Validasi surat jaminan perusahaan (Letter of Guarantee) untuk tagihan piutang', icon: FileText },
  'opt-inclusive-tax': { title: 'Inclusive Tax Settings', category: 'Configuration Option', desc: 'Penetapan apakah harga kamar yang ditampilkan sudah termasuk PB1 & Service', icon: DollarSign },
  'opt-room-allocation': { title: 'Room Allocation by Source', category: 'Configuration Option', desc: 'Alokasi kuota kamar otomatis untuk saluran OTA dan Travel Agent rekanan', icon: Sliders },
  'opt-yield': { title: 'Yield Settings', category: 'Configuration Option', desc: 'Strategi penyesuaian harga dinamis otomatis saat tingkat okupansi tinggi', icon: Sliders },
  'opt-localization': { title: 'Localization Settings', category: 'Configuration Option', desc: 'Pengaturan zona waktu (WIB, WITA, WIT) dan format mata uang Rupiah', icon: Globe },
  'opt-financial-period': { title: 'Financial Period', category: 'Configuration Option', desc: 'Periode kalender fiskal pembukuan operasional hotel', icon: Calendar },
  'opt-room-layout': { title: 'Room Layout Options', category: 'Configuration Option', desc: 'Preferensi tampilan matriks denah kamar pada layar kasir', icon: Maximize2 },
  'opt-guest-name': { title: 'Guest Name Setting', category: 'Configuration Option', desc: 'Format penulisan gelar tamu (Mr, Mrs, Ms, Prof, Dr, Haji)', icon: UserCheck },
  'opt-view-option': { title: 'View Option', category: 'Configuration Option', desc: 'Pengaturan kolom data yang ditampilkan pada daftar reservasi', icon: Sliders },
  'opt-mykad': { title: 'MyKad / KTP Scanner', category: 'Configuration Option', desc: 'Integrasi hardware scanner identitas otomatis saat check-in', icon: Shield },
  'opt-extra-charge-setting': { title: 'Extra Charge Setting', category: 'Configuration Option', desc: 'Otomatisasi pembebanan biaya incidental ke nomor kamar', icon: Package },
  'opt-forex': { title: 'Forex Module', category: 'Configuration Option', desc: 'Aktivasi konversi valuta asing dan komisi penukaran uang tamu', icon: DollarSign },
  'opt-auto-update': { title: 'Auto Update Settings', category: 'Configuration Option', desc: 'Pembaruan otomatis kurs mata uang dan tarif OTA secara berkala', icon: RefreshCw },
  'opt-general-email': { title: 'General Email Settings', category: 'Configuration Option', desc: 'Konfigurasi server SMTP hotel untuk pengiriman surat resmi', icon: MailIcon },
  'opt-reservation-email': { title: 'Reservation Email Settings', category: 'Configuration Option', desc: 'Template email konfirmasi reservasi dan voucher menginap tamu', icon: MailIcon },
  'opt-cc-server': { title: 'Credit Card Server', category: 'Configuration Option', desc: 'Koneksi ke payment gateway kartu kredit online & EDC bank', icon: DollarSign },
  'opt-cc-method': { title: 'Credit Card Charge Method', category: 'Configuration Option', desc: 'Metode otorisasi kartu: Manual Key-in, Swiped, Contactless Chip', icon: DollarSign },
  'opt-cc-mask': { title: 'Mask Credit Card Number', category: 'Configuration Option', desc: 'Keamanan PCI-DSS sensor nomor kartu kredit (hanya tampil 4 digit terakhir)', icon: Lock },
  'opt-cc-reservation': { title: 'Credit Card Reservation Settings', category: 'Configuration Option', desc: 'Validasi kartu kredit sebagai jaminan garansi booking kamar', icon: DollarSign },
  'opt-print-invoice': { title: 'Print Invoice At', category: 'Configuration Option', desc: 'Pengaturan printer thermal / A4 untuk cetak faktur kasir', icon: Printer },
  'opt-print-folio': { title: 'Print Folio Option', category: 'Configuration Option', desc: 'Format cetak guest folio tamu: Ringkas atau Rinci per transaksi', icon: Printer },
  'opt-print-reservation': { title: 'Print Reservation Option', category: 'Configuration Option', desc: 'Format cetak formulir konfirmasi pemesanan kamar', icon: Printer },
  'opt-print-regform': { title: 'Registration Form Setting', category: 'Configuration Option', desc: 'Pengaturan formulir registrasi tanda tangan tamu saat check-in', icon: Printer },
  'opt-print-cashier': { title: 'Cashier Report Print Settings', category: 'Configuration Option', desc: 'Cetak rekap kasir tutup shift (Cashier Balance Report)', icon: Printer },
  'opt-print-other': { title: 'Other Print Option', category: 'Configuration Option', desc: 'Pilihan cetak tanda terima penitipan barang & pass kartu kamar', icon: Printer },
  'opt-email-template': { title: 'Email Template Settings', category: 'Configuration Option', desc: 'Editor template pesan email ucapan selamat datang dan terima kasih', icon: MailIcon },
  'opt-duplicate-copy': { title: 'Duplicate Copy Settings', category: 'Configuration Option', desc: 'Cetak salinan duplikat untuk arsip akuntansi dan tamu', icon: Printer },
  'opt-folio-exchange-rate': { title: 'Exchange Rate for Folio', category: 'Configuration Option', desc: 'Pilihan kurs transaksi folio: Kurs hari check-in atau hari pembayaran', icon: DollarSign },
  'opt-print-receipt': { title: 'Receipt Settings', category: 'Configuration Option', desc: 'Format kwitansi tanda terima pembayaran resmi hotel', icon: Printer },
  'opt-notice': { title: 'Notice Tab', category: 'Configuration Option', desc: 'Pengumuman internal antar shift front desk dan catatan memo GM', icon: Bell },
  'opt-ftp': { title: 'FTP Settings', category: 'Configuration Option', desc: 'Pengaturan server cadangan FTP untuk arsip dokumen otomatis', icon: Globe },
  'opt-module-settings': { title: 'Module Settings', category: 'Configuration Option', desc: 'Aktivasi fitur modul opsional restoran POS dan spa', icon: Sliders },
  'opt-call-posting': { title: 'Call Posting Integration', category: 'Configuration Option', desc: 'Integrasi PABX telepon kamar hotel untuk posting tagihan pulsa otomatis', icon: Cpu },
  'opt-accounting-interface': { title: 'Accounting Interface', category: 'Configuration Option', desc: 'Sinkronisasi jurnal transaksi front office ke sistem General Ledger', icon: DollarSign },
  'opt-web-reservation': { title: 'Web Reservation Integration', category: 'Configuration Option', desc: 'Koneksi API pemesanan langsung dari website hotel', icon: Globe },
  'opt-door-lock': { title: 'Electronic Key Lock (Door Lock)', category: 'Configuration Option', desc: 'Driver hardware encoder RFID kartu pintu kamar (Orbita/VingCard/Dormakaba)', icon: KeyRound },
  'opt-raw': { title: 'Report Any Where (RAW)', category: 'Configuration Option', desc: 'Akses laporan manajemen perhotelan jarak jauh via cloud API', icon: Globe },
  'opt-shomoos': { title: 'Shomoos Integration', category: 'Configuration Option', desc: 'Integrasi pelaporan tamu asing ke sistem imigrasi / kepolisian', icon: Shield },
  'opt-cash-drawer': { title: 'Hardware Cash Drawer', category: 'Configuration Option', desc: 'Pengaturan kick-drawer otomatis laci kasir saat transaksi tunai', icon: Lock },
  'opt-internet-interface': { title: 'Internet Interface', category: 'Configuration Option', desc: 'Integrasi billing WiFi hotspot hotel berdasarkan nomor kamar tamu', icon: Wifi },
  'opt-notif-guest': { title: 'Notification for Guest', category: 'Configuration Option', desc: 'Otomatisasi pengiriman notifikasi WhatsApp & Email ke tamu', icon: Bell },
  'opt-notif-users': { title: 'Notification for Users', category: 'Configuration Option', desc: 'Peringatan otomatis ke staf FO saat ada booking baru atau VIP datang', icon: Bell },
  'opt-formula': { title: 'Formula Tab', category: 'Configuration Option', desc: 'Kustomisasi rumus perhitungan revenue, pajak majemuk, dan surcharge', icon: Sliders }
};

function ClockIcon(props: any) {
  return <Calendar {...props} />;
}
function MailIcon(props: any) {
  return <FileText {...props} />;
}

export default function DedicatedConfigurationSectionPage() {
  const params = useParams();
  const router = useRouter();
  const section = (params?.section as string) || 'property-info';

  const meta = SECTION_META[section] || {
    title: section.replace('opt-', '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    category: 'Hotel Configuration',
    desc: `Manajemen data dan parameter operasional untuk ${section}`,
    icon: Settings
  };

  const IconComponent = meta.icon || Settings;

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Live Branches State from /organization/branches
  const [branches, setBranches] = useState<any[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('');
  const [loadingBranches, setLoadingBranches] = useState<boolean>(false);
  const [isSavingProperty, setIsSavingProperty] = useState<boolean>(false);
  const [showAddPropertyModal, setShowAddPropertyModal] = useState<boolean>(false);
  const [newPropForm, setNewPropForm] = useState<any>({
    name: '',
    code: '',
    hospitality_type: 'hotel',
    star_rating: 4,
    tdup_license: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    total_floors: 2,
    total_rooms: 25,
    max_guests_capacity: 60,
    table_count: 10,
    check_in_time: '14:00',
    check_out_time: '12:00',
    timezone: 'Asia/Jakarta',
    amenities: ['free_wifi', 'restaurant', 'parking'],
    brand: 'Royal Heritage Hotels',
    category: ''
  });

  // Property Information Form State
  const [propertyForm, setPropertyForm] = useState<any>({
    id: '',
    name: 'Royal Heritage Resort & Spa Bali',
    code: 'RH-BALI',
    brand: 'Royal Heritage Hotels',
    category: '5-Star Luxury Resort & Villas',
    hospitality_type: 'resort',
    star_rating: 5,
    tdup_license: 'TDUP/551.1/0492/DISPAR/2024',
    address: 'Jl. Pantai Berawa No. 88, Canggu, Badung, Bali 80361',
    phone: '0361-8499201',
    email: 'info@royalheritagebali.com',
    website: 'https://royalheritagebali.com',
    check_in_time: '14:00',
    check_out_time: '12:00',
    total_floors: 4,
    total_rooms: 65,
    max_guests_capacity: 150,
    table_count: 24,
    amenities: ['swimming_pool', 'spa', 'gym', 'restaurant', 'free_wifi', 'beach_access', 'bar_lounge', 'meeting_room', 'parking'],
    latitude: -8.6631,
    longitude: 115.1384,
    timezone: 'Asia/Makassar',
    npwp: '01.234.567.8-901.000',
    currency: 'IDR',
    is_main_branch: true,
    is_active: true
  });

  const applyBranchToForm = (b: any) => {
    setPropertyForm({
      id: b.id,
      name: b.name || '',
      code: b.code || '',
      brand: b.hospitality_config?.brand || '',
      category: b.hospitality_config?.category || '',
      hospitality_type: b.hospitality_type || 'hotel',
      star_rating: b.star_rating ?? 5,
      tdup_license: b.tdup_license || '',
      address: b.address || '',
      phone: b.phone || '',
      email: b.email || '',
      website: b.website || '',
      check_in_time: b.check_in_time || '14:00',
      check_out_time: b.check_out_time || '12:00',
      total_floors: b.total_floors || 1,
      total_rooms: b.total_rooms || 0,
      max_guests_capacity: b.max_guests_capacity || 0,
      table_count: b.table_count || 0,
      amenities: Array.isArray(b.amenities) ? b.amenities : [],
      latitude: b.latitude,
      longitude: b.longitude,
      timezone: b.timezone || 'Asia/Jakarta',
      npwp: b.npwp || '',
      payment_accounts: b.hospitality_config?.payment_accounts || '',
      currency: b.hospitality_config?.currency || 'IDR',
      is_main_branch: b.is_main_branch || false,
      is_active: b.is_active ?? true
    });
  };

  const fetchBranches = async () => {
    try {
      setLoadingBranches(true);
      const res = await api.get('/organization/branches');
      const branchList = Array.isArray(res) ? res : (res?.items || []);
      setBranches(branchList);
      if (branchList.length > 0) {
        // Prioritize active branch selected from header dropdown
        let targetId = cookieHelper.get('active_branch_id');
        if (!targetId) {
          try {
            const userStr = cookieHelper.get('user');
            if (userStr) {
              const u = JSON.parse(userStr);
              targetId = u.active_branch_id || u.allowed_branches?.[0]?.id;
            }
          } catch (e) {}
        }
        const currentActive = branchList.find((b: any) => b.id === targetId) 
          || branchList.find((b: any) => b.is_main_branch) 
          || branchList[0];
        setActiveBranchId(currentActive.id);
        applyBranchToForm(currentActive);
      }
    } catch (err: any) {
      console.error('Failed to load branches:', err);
    } finally {
      setLoadingBranches(false);
    }
  };

  const handleSelectBranch = (b: any) => {
    setActiveBranchId(b.id);
    applyBranchToForm(b);
  };

  const handleSaveProperty = async () => {
    if (!activeBranchId) return;
    try {
      setIsSavingProperty(true);
      const payload = {
        name: propertyForm.name,
        code: propertyForm.code,
        address: propertyForm.address,
        phone: propertyForm.phone,
        email: propertyForm.email,
        website: propertyForm.website,
        hospitality_type: propertyForm.hospitality_type,
        star_rating: propertyForm.star_rating,
        tdup_license: propertyForm.tdup_license,
        check_in_time: propertyForm.check_in_time,
        check_out_time: propertyForm.check_out_time,
        total_floors: Number(propertyForm.total_floors) || 1,
        total_rooms: Number(propertyForm.total_rooms) || 0,
        max_guests_capacity: Number(propertyForm.max_guests_capacity) || 0,
        table_count: Number(propertyForm.table_count) || 0,
        amenities: propertyForm.amenities || [],
        latitude: propertyForm.latitude ? Number(propertyForm.latitude) : undefined,
        longitude: propertyForm.longitude ? Number(propertyForm.longitude) : undefined,
        timezone: propertyForm.timezone || 'Asia/Jakarta',
        npwp: propertyForm.npwp || '',
        // Isi lain (pajak, service, nama wilayah) dipertahankan; server menimpa seluruh kolom ini
        hospitality_config: {
          ...branches.find((b: any) => b.id === activeBranchId)?.hospitality_config,
          brand: propertyForm.brand,
          category: propertyForm.category,
          payment_accounts: (propertyForm.payment_accounts || '').trim(),
          currency: propertyForm.currency || 'IDR'
        }
      };
      await api.put(`/organization/branches/${activeBranchId}`, payload);
      notify('Profil properti berhasil disimpan & disinkronisasi ke Master Cabang!');
      await fetchBranches();
      loadHotelIdentity().catch((e) => console.error('Gagal memuat identitas hotel:', e));
    } catch (err: any) {
      notify('Gagal menyimpan properti: ' + (err?.message || 'Error'), false);
    } finally {
      setIsSavingProperty(false);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropForm.name?.trim()) {
      notify('Nama properti wajib diisi!', false);
      return;
    }
    try {
      const payload = {
        ...newPropForm,
        is_active: true,
        total_floors: Number(newPropForm.total_floors) || 1,
        total_rooms: Number(newPropForm.total_rooms) || 0,
        max_guests_capacity: Number(newPropForm.max_guests_capacity) || 0,
        table_count: Number(newPropForm.table_count) || 0,
        hospitality_config: {
          brand: newPropForm.brand || '',
          currency: 'IDR'
        }
      };
      const res = await api.post('/organization/branches', payload);
      notify('Properti hospitality baru berhasil ditambahkan!');
      setShowAddPropertyModal(false);
      await fetchBranches();
      if (res?.id) {
        setActiveBranchId(res.id);
        applyBranchToForm(res);
      }
    } catch (err: any) {
      notify('Gagal menambahkan properti: ' + (err?.message || 'Error'), false);
    }
  };

  useEffect(() => {
    if (section === 'business-sources') {
      router.replace('/hotel/configuration/business-sources');
    } else if (section === 'season-types') {
      router.replace('/hotel/configuration/season-types');
    } else if (section === 'seasons') {
      router.replace('/hotel/configuration/seasons');
    } else if (section === 'national-holidays' || section === 'libur-nasional' || section === 'public-holidays') {
      router.replace('/hotel/configuration/national-holidays');
    } else if (section === 'amenities') {
      router.replace('/hotel/configuration/amenities');
    } else if (section === 'room-owners') {
      router.replace('/hotel/configuration/room-owners');
    } else if (section === 'tax-info') {
      router.replace('/hotel/configuration/tax-info');
    } else if (section === 'exchange-rates') {
      router.replace('/hotel/configuration/exchange-rates');
    } else if (section === 'settlement-types') {
      router.replace('/hotel/configuration/settlement-types');
    } else if (section === 'extra-charges') {
      router.replace('/hotel/configuration/extra-charges');
    } else if (section === 'packages') {
      router.replace('/hotel/configuration/packages');
    } else if (section === 'deposits') {
      router.replace('/hotel/configuration/deposits');
    } else if (section === 'dnr-reasons') {
      router.replace('/hotel/configuration/dnr-reasons');
    } else if (section === 'room-status-colors') {
      router.replace('/hotel/configuration/room-status-colors');
    } else if (section === 'room-operation' || section === 'room-size' || section === 'auto-arrange') {
      router.replace('/hotel/configuration/room-operation');
    } else if (section === 'floor-plan-elements') {
      router.replace('/hotel/configuration/floor-plan-elements');
    } else if (section === 'identity-types') {
      router.replace('/hotel/configuration/identity-types');
    } else if (section === 'grm-master' || section === 'grm') {
      router.replace('/hotel/configuration/grm-master');
    } else if (section === 'followup-types') {
      router.replace('/hotel/configuration/followup-types');
    } else if (section === 'revenue-breakdown') {
      router.replace('/hotel/configuration/revenue-breakdown');
    } else if (section === 'meal-plans') {
      router.replace('/hotel/configuration/meal-plans');
    } else if (section === 'transport-mode') {
      router.replace('/hotel/configuration/transport-mode');
    } else if (section === 'transport-names') {
      router.replace('/hotel/configuration/transport-names');
    } else if (section === 'transport-stations') {
      router.replace('/hotel/configuration/transport-stations');
    } else if (section === 'transport-schedules') {
      router.replace('/hotel/configuration/transport-schedules');
    } else if (section === 'non-rental-objects') {
      router.replace('/hotel/configuration/non-rental-objects');
    } else if (section === 'options' || section === 'configuration-options') {
      router.replace('/hotel/configuration/options?tab=general');
    } else if (section.startsWith('opt-')) {
      const optMap: Record<string, string> = {
        'opt-report': 'general',
        'opt-invoice': 'general',
        'opt-image': 'general',
        'opt-night-audit': 'general',
        'opt-financial-period': 'general',
        'opt-auto-update': 'general',
        'opt-forex': 'general',
        'opt-allowance': 'general',
        'opt-checkpoint': 'general',
        'opt-identity-setting': 'general',
        'opt-mandatory-checkin': 'general',
        'opt-purge-guest-data': 'general',
        'opt-rent-option': 'rental',
        'opt-checkin-checkout': 'rental',
        'opt-weekend': 'rental',
        'opt-credit-limit': 'rental',
        'opt-meal-plan': 'rental',
        'opt-city-ledger-mandatory': 'rental',
        'opt-inclusive-tax': 'rental',
        'opt-room-allocation': 'rental',
        'opt-yield': 'rental',
        'opt-extra-charge-setting': 'rental',
        'opt-localization': 'display',
        'opt-room-layout': 'display',
        'opt-guest-name': 'display',
        'opt-view-option': 'display',
        'opt-mykad': 'display',
        'opt-general-email': 'email',
        'opt-reservation-email': 'email',
        'opt-email-template': 'email',
        'opt-cc-server': 'credit-card',
        'opt-cc-method': 'credit-card',
        'opt-cc-mask': 'credit-card',
        'opt-cc-reservation': 'credit-card',
        'opt-print-invoice': 'print-option',
        'opt-print-folio': 'print-option',
        'opt-print-reservation': 'print-option',
        'opt-print-regform': 'print-option',
        'opt-print-cashier': 'print-option',
        'opt-print-other': 'print-option',
        'opt-duplicate-copy': 'print-option',
        'opt-print-receipt': 'print-option',
        'opt-folio-exchange-rate': 'print-option',
        'opt-notice': 'notice',
        'opt-module-settings': 'miscellaneous',
        'opt-ftp': 'miscellaneous',
        'opt-call-posting': 'integration',
        'opt-accounting-interface': 'integration',
        'opt-web-reservation': 'integration',
        'opt-door-lock': 'integration',
        'opt-shomoos': 'integration',
        'opt-cash-drawer': 'integration',
        'opt-internet-interface': 'integration',
        'opt-notif-guest': 'notification',
        'opt-notif-users': 'notification',
        'opt-formula': 'formula'
      };
      const targetTab = optMap[section] || 'general';
      router.replace(`/hotel/configuration/options?tab=${targetTab}`);
    }
  }, [section, router]);

  useEffect(() => {
    fetchBranches();
  }, []);

  // Towers Master Data State (PMS Standard)
  const [towersData, setTowersData] = useState<any[]>([
    { id: '1', alias: 'MRT', name: 'Main Resort Tower (Tower A)', tower_type: 'Main Building', total_floors: 3, sort_key: 0, sort_order: 0, description: 'Gedung utama 3 lantai hotel, Grand Lobby, all-day dining & 60 kamar (Lantai 1-3)', floors_count: 3, is_active: true },
    { id: '2', alias: 'SKY', name: 'Skyline Executive Wing (Tower B)', tower_type: 'Executive Wing', total_floors: 1, sort_key: 1, sort_order: 1, description: 'Sayap eksekutif lantai 4 dengan view panorama laut lepas & 20 kamar Deluxe Premier (Lantai 4)', floors_count: 1, is_active: true },
    { id: '3', alias: 'LAG', name: 'Lagoon Suites & Penthouse (Tower C)', tower_type: 'Luxury Suites & Penthouse', total_floors: 1, sort_key: 2, sort_order: 2, description: 'Lantai 5 VIP Suites & Penthouse dengan private pool/jacuzzi & butler 24 jam (Lantai 5)', floors_count: 1, is_active: true }
  ]);

  const [towerSearch, setTowerSearch] = useState('');
  const [towerShowInactive, setTowerShowInactive] = useState(false);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>('1');
  const [isTowerModalOpen, setIsTowerModalOpen] = useState(false);
  const [towerEditId, setTowerEditId] = useState<string | null>(null);
  const [towerForm, setTowerForm] = useState({
    alias: '',
    name: '',
    tower_type: 'Main Building',
    total_floors: 1,
    description: '',
    sort_key: 0,
    is_active: true
  });
  const [isTowerSaving, setIsTowerSaving] = useState(false);
  const [isTowerOptionsOpen, setIsTowerOptionsOpen] = useState(false);
  const towerOptionsRef = useRef<HTMLDivElement>(null);

  const fetchTowers = useCallback(async () => {
    try {
      const res = await api.get('/hotel/towers');
      if (Array.isArray(res) && res.length > 0) {
        setTowersData(res);
        setSelectedTowerId(prev => (res.some((t: any) => t.id === prev) ? prev : res[0].id));
      }
    } catch (e) {
      console.error('Error loading towers:', e);
    }
  }, []);

  useEffect(() => {
    if (section === 'towers') {
      fetchTowers();
    }
  }, [section, fetchTowers]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (towerOptionsRef.current && !towerOptionsRef.current.contains(e.target as Node)) {
        setIsTowerOptionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredTowers = useMemo(() => {
    return towersData.filter((tw: any) => {
      if (!towerShowInactive && tw.is_active === false) return false;
      if (towerSearch.trim()) {
        const q = towerSearch.toLowerCase();
        const aliasMatch = (tw.alias || '').toLowerCase().includes(q);
        const nameMatch = (tw.name || '').toLowerCase().includes(q);
        const typeMatch = (tw.tower_type || '').toLowerCase().includes(q);
        const descMatch = (tw.description || '').toLowerCase().includes(q);
        return aliasMatch || nameMatch || typeMatch || descMatch;
      }
      return true;
    }).sort((a: any, b: any) => (a.sort_key ?? a.sort_order ?? 0) - (b.sort_key ?? b.sort_order ?? 0));
  }, [towersData, towerShowInactive, towerSearch]);

  const selectedTowerItem = useMemo(() => {
    return towersData.find((t: any) => t.id === selectedTowerId) || null;
  }, [towersData, selectedTowerId]);

  const handleOpenNewTower = () => {
    setTowerEditId(null);
    setTowerForm({
      alias: '',
      name: '',
      tower_type: 'Main Building',
      total_floors: 1,
      description: '',
      sort_key: towersData.length,
      is_active: true
    });
    setIsTowerModalOpen(true);
  };

  const handleOpenEditTower = (item?: any) => {
    const target = item || selectedTowerItem;
    if (!target) {
      notify('Pilih tower pada tabel terlebih dahulu', false);
      return;
    }
    setTowerEditId(target.id);
    setTowerForm({
      alias: target.alias || '',
      name: target.name || '',
      tower_type: target.tower_type || 'Main Building',
      total_floors: target.total_floors || 1,
      description: target.description || '',
      sort_key: target.sort_key ?? target.sort_order ?? 0,
      is_active: target.is_active ?? true
    });
    setIsTowerModalOpen(true);
  };

  const handleDeleteTower = async (item?: any) => {
    const target = item || selectedTowerItem;
    if (!target) {
      notify('Pilih tower yang ingin dihapus', false);
      return;
    }
    if (!confirm(`Hapus tower "${target.name}" (${target.alias})?`)) return;
    try {
      if (target.id && !String(target.id).match(/^[0-9]+$/)) {
        await api.delete(`/hotel/towers/${target.id}`);
      }
      setTowersData(prev => prev.filter(t => t.id !== target.id));
      notify('Tower berhasil dihapus');
      fetchTowers();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus tower', false);
    }
  };

  const handleSaveTower = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!towerForm.alias.trim()) {
      notify('Kode Alias Tower wajib diisi (contoh: MRT, SKY, BLK-A)', false);
      return;
    }
    if (!towerForm.name.trim()) {
      notify('Nama Tower / Gedung wajib diisi (contoh: Main Resort Tower)', false);
      return;
    }

    // Validation when Tower is set to Inactive (Unchecked)
    const targetTowerName = selectedTowerItem?.name || towerForm.name;
    const targetTowerAlias = selectedTowerItem?.alias || towerForm.alias;
    const linkedFloors = floorsData.filter(
      f => f.building_name === targetTowerName || f.building_name === targetTowerAlias || f.building_name === towerForm.name
    );
    const activeLinkedFloors = linkedFloors.filter(f => f.is_active !== false);

    if (towerForm.is_active === false && activeLinkedFloors.length > 0) {
      const confirmed = window.confirm(
        `PERINGATAN OPERASIONAL:\nTower "${towerForm.name}" akan dinonaktifkan.\n\nSistem akan otomatis me-nonaktifkan ${activeLinkedFloors.length} lantai (${activeLinkedFloors.map(f => f.alias || f.name).join(', ')}), seluruh tata letak kamar, dan paket tarif pada tower ini.\n\nLanjutkan simpan dan nonaktifkan?`
      );
      if (!confirmed) {
        return;
      }
    }

    setIsTowerSaving(true);
    try {
      const payload = {
        alias: towerForm.alias.trim().toUpperCase(),
        name: towerForm.name.trim(),
        tower_type: towerForm.tower_type,
        total_floors: Number(towerForm.total_floors) || 1,
        description: towerForm.description.trim(),
        sort_key: Number(towerForm.sort_key) || 0,
        sort_order: Number(towerForm.sort_key) || 0,
        is_active: towerForm.is_active
      };

      if (towerEditId && !String(towerEditId).match(/^[0-9]+$/)) {
        await api.put(`/hotel/towers/${towerEditId}`, payload);
      } else {
        await api.post('/hotel/towers', payload);
      }

      // Cascade deactivation in local floor management state if unchecked
      if (towerForm.is_active === false) {
        setFloorsData(prev => prev.map(f => {
          if (f.building_name === targetTowerName || f.building_name === targetTowerAlias || f.building_name === towerForm.name || f.building_name === towerForm.alias) {
            return { ...f, is_active: false };
          }
          return f;
        }));
      }

      notify(
        towerEditId
          ? (towerForm.is_active ? 'Data tower berhasil diperbarui!' : `Tower "${towerForm.name}" dan seluruh lantai terkait dinonaktifkan!`)
          : 'Tower baru berhasil ditambahkan!'
      );
      setIsTowerModalOpen(false);
      fetchTowers();
      if (fetchFloors) fetchFloors();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan tower', false);
    } finally {
      setIsTowerSaving(false);
    }
  };

  const handleExportTowersCSV = () => {
    if (filteredTowers.length === 0) {
      notify('Tidak ada data tower untuk diekspor', false);
      return;
    }
    const headers = ['Alias', 'Name', 'Tower Type', 'Total Floors', 'Description', 'Sort Key', 'Status'];
    const rows = filteredTowers.map((tw: any) => [
      `"${tw.alias || ''}"`,
      `"${tw.name || ''}"`,
      `"${tw.tower_type || ''}"`,
      tw.total_floors || 1,
      `"${(tw.description || '').replace(/"/g, '""')}"`,
      tw.sort_key ?? tw.sort_order ?? 0,
      tw.is_active ? 'Active' : 'Inactive'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Tower_Master_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsTowerOptionsOpen(false);
    notify('Daftar tower berhasil diekspor ke CSV');
  };

  const handleToggleActiveTower = async () => {
    if (!selectedTowerItem) return;
    const willDeactivate = selectedTowerItem.is_active !== false;

    if (willDeactivate) {
      const linkedFloors = floorsData.filter(
        f => f.building_name === selectedTowerItem.name || f.building_name === selectedTowerItem.alias
      );
      const activeLinkedFloors = linkedFloors.filter(f => f.is_active !== false);

      if (activeLinkedFloors.length > 0) {
        const confirmed = window.confirm(
          `PERINGATAN OPERASIONAL:\nMenonaktifkan tower "${selectedTowerItem.name}" akan otomatis me-nonaktifkan ${activeLinkedFloors.length} lantai (${activeLinkedFloors.map(f => f.alias || f.name).join(', ')}), seluruh tata letak kamar, dan paket tarif pada tower ini.\n\nLanjutkan penonaktifan tower?`
        );
        if (!confirmed) {
          setIsTowerOptionsOpen(false);
          return;
        }
      }
    }

    try {
      if (selectedTowerItem.id && !String(selectedTowerItem.id).match(/^[0-9]+$/)) {
        await api.put(`/hotel/towers/${selectedTowerItem.id}`, {
          is_active: !selectedTowerItem.is_active
        });
      }
      setTowersData(prev => prev.map(t => t.id === selectedTowerItem.id ? { ...t, is_active: !t.is_active } : t));

      if (willDeactivate) {
        setFloorsData(prev => prev.map(f => {
          if (f.building_name === selectedTowerItem.name || f.building_name === selectedTowerItem.alias) {
            return { ...f, is_active: false };
          }
          return f;
        }));
      }

      notify(willDeactivate ? `Tower "${selectedTowerItem.name}" dan lantai terkait telah dinonaktifkan` : `Tower "${selectedTowerItem.name}" berhasil diaktifkan`);
      fetchTowers();
      if (fetchFloors) fetchFloors();
    } catch (e: any) {
      notify(e?.message || 'Gagal memperbarui status tower', false);
    }
    setIsTowerOptionsOpen(false);
  };

  // Floors Master Data State (PMS Standard)
  const [floorsData, setFloorsData] = useState<any[]>([
    { id: '1', alias: 'A-01', name: 'Lantai 1 - Garden & Courtyard', floor_name: 'Lantai 1 - Garden & Courtyard', floor_number: 1, sort_key: 1, sort_order: 1, description: 'Lantai 1 dekat Lobby & Taman (Kamar 101 - 120)', building_name: 'Main Resort Tower (Tower A)', rooms_count: 20, is_active: true },
    { id: '2', alias: 'A-02', name: 'Lantai 2 - Superior Wing', floor_name: 'Lantai 2 - Superior Wing', floor_number: 2, sort_key: 2, sort_order: 2, description: 'Lantai 2 Superior Wing (Kamar 201 - 220)', building_name: 'Main Resort Tower (Tower A)', rooms_count: 20, is_active: true },
    { id: '3', alias: 'A-03', name: 'Lantai 3 - Premier Wing', floor_name: 'Lantai 3 - Premier Wing', floor_number: 3, sort_key: 3, sort_order: 3, description: 'Lantai 3 Premier Wing (Kamar 301 - 320)', building_name: 'Main Resort Tower (Tower A)', rooms_count: 20, is_active: true },
    { id: '4', alias: 'B-04', name: 'Lantai 4 - Executive Wing', floor_name: 'Lantai 4 - Executive Wing', floor_number: 4, sort_key: 4, sort_order: 4, description: 'Lantai 4 Deluxe Executive Wing (Kamar 401 - 420)', building_name: 'Skyline Executive Wing (Tower B)', rooms_count: 20, is_active: true },
    { id: '5', alias: 'C-05', name: 'Lantai 5 - Suites & Penthouse', floor_name: 'Lantai 5 - Suites & Penthouse', floor_number: 5, sort_key: 5, sort_order: 5, description: 'Lantai 5 VIP Suites & Penthouse (Kamar 501 - 520)', building_name: 'Lagoon Suites & Penthouse (Tower C)', rooms_count: 20, is_active: true }
  ]);

  const [floorSearch, setFloorSearch] = useState('');
  const [floorShowInactive, setFloorShowInactive] = useState(false);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>('1');
  const [isFloorModalOpen, setIsFloorModalOpen] = useState(false);
  const [floorEditId, setFloorEditId] = useState<string | null>(null);
  const [floorForm, setFloorForm] = useState({
    alias: '',
    name: '',
    description: '',
    sort_key: 0,
    building_name: 'Main Resort Tower',
    is_active: true
  });
  const [isFloorSaving, setIsFloorSaving] = useState(false);
  const [isFloorOptionsOpen, setIsFloorOptionsOpen] = useState(false);
  const floorOptionsRef = useRef<HTMLDivElement>(null);

  // Linear Tariff Options State
  const [isLinearOptionsOpen, setIsLinearOptionsOpen] = useState(false);
  const linearOptionsRef = useRef<HTMLDivElement>(null);

  const fetchFloors = useCallback(async () => {
    try {
      const res = await api.get('/hotel/floors');
      if (Array.isArray(res) && res.length > 0) {
        setFloorsData(res);
        setSelectedFloorId(prev => (res.some((f: any) => f.id === prev) ? prev : res[0].id));
      }
    } catch (e) {
      console.error('Error loading floors:', e);
    }
  }, []);

  useEffect(() => {
    if (section === 'floors') {
      fetchFloors();
    }
  }, [section, fetchFloors]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (floorOptionsRef.current && !floorOptionsRef.current.contains(e.target as Node)) {
        setIsFloorOptionsOpen(false);
      }
      if (linearOptionsRef.current && !linearOptionsRef.current.contains(e.target as Node)) {
        setIsLinearOptionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredFloors = useMemo(() => {
    return floorsData.filter((fl: any) => {
      if (!floorShowInactive && fl.is_active === false) return false;
      if (floorSearch.trim()) {
        const q = floorSearch.toLowerCase();
        const aliasMatch = (fl.alias || '').toLowerCase().includes(q);
        const nameMatch = (fl.name || fl.floor_name || '').toLowerCase().includes(q);
        const descMatch = (fl.description || '').toLowerCase().includes(q);
        return aliasMatch || nameMatch || descMatch;
      }
      return true;
    }).sort((a: any, b: any) => (a.sort_key ?? a.sort_order ?? 0) - (b.sort_key ?? b.sort_order ?? 0));
  }, [floorsData, floorShowInactive, floorSearch]);

  const selectedFloorItem = useMemo(() => {
    return floorsData.find((f: any) => f.id === selectedFloorId) || null;
  }, [floorsData, selectedFloorId]);

  const handleOpenNewFloor = () => {
    setFloorEditId(null);
    setFloorForm({
      alias: '',
      name: '',
      description: '',
      sort_key: floorsData.length,
      building_name: 'Main Resort Tower',
      is_active: true
    });
    setIsFloorModalOpen(true);
  };

  const handleOpenEditFloor = (item?: any) => {
    const target = item || selectedFloorItem;
    if (!target) {
      notify('Pilih lantai pada tabel terlebih dahulu', false);
      return;
    }
    setFloorEditId(target.id);
    setFloorForm({
      alias: target.alias || '',
      name: target.name || target.floor_name || '',
      description: target.description || '',
      sort_key: target.sort_key ?? target.sort_order ?? 0,
      building_name: target.building_name || 'Main Resort Tower',
      is_active: target.is_active ?? true
    });
    setIsFloorModalOpen(true);
  };

  const handleDeleteFloor = async (item?: any) => {
    const target = item || selectedFloorItem;
    if (!target) {
      notify('Pilih lantai yang ingin dihapus', false);
      return;
    }
    if (!confirm(`Hapus lantai "${target.name || target.floor_name}" (${target.alias})?`)) return;
    try {
      if (target.id && !String(target.id).match(/^[0-9]+$/)) {
        await api.delete(`/hotel/floors/${target.id}`);
      }
      setFloorsData(prev => prev.filter(f => f.id !== target.id));
      notify('Lantai berhasil dihapus');
      fetchFloors();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus lantai', false);
    }
  };

  const handleSaveFloor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!floorForm.alias.trim()) {
      notify('Kode Alias Lantai wajib diisi (contoh: GNDF, FSTF)', false);
      return;
    }
    if (!floorForm.name.trim()) {
      notify('Nama Lengkap Lantai wajib diisi (contoh: Ground Floor)', false);
      return;
    }

    // Validation: prevent activating floor if parent tower is inactive
    const parentTower = towersData.find(tw => tw.name === floorForm.building_name || tw.alias === floorForm.building_name);
    if (parentTower && parentTower.is_active === false && floorForm.is_active) {
      notify(`Tower / Gedung "${parentTower.name}" sedang NONAKTIF. Aktifkan tower terlebih dahulu sebelum mengaktifkan lantai.`, false);
      return;
    }

    setIsFloorSaving(true);
    try {
      const payload = {
        alias: floorForm.alias.trim().toUpperCase(),
        floor_name: floorForm.name.trim(),
        description: floorForm.description.trim(),
        sort_key: Number(floorForm.sort_key) || 0,
        sort_order: Number(floorForm.sort_key) || 0,
        floor_number: Number(floorForm.sort_key) || 0,
        building_name: floorForm.building_name || 'Main Resort Tower',
        is_active: floorForm.is_active
      };

      if (floorEditId && !String(floorEditId).match(/^[0-9]+$/)) {
        await api.put(`/hotel/floors/${floorEditId}`, payload);
      } else {
        await api.post('/hotel/floors', payload);
      }
      notify(floorEditId ? 'Data lantai berhasil diperbarui!' : 'Lantai baru berhasil ditambahkan!');
      setIsFloorModalOpen(false);
      fetchFloors();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan lantai', false);
    } finally {
      setIsFloorSaving(false);
    }
  };

  const handleExportFloorsCSV = () => {
    if (filteredFloors.length === 0) {
      notify('Tidak ada data lantai untuk diekspor', false);
      return;
    }
    const headers = ['Alias', 'Name', 'Description', 'Sort Key', 'Building', 'Status'];
    const rows = filteredFloors.map((fl: any) => [
      `"${fl.alias || ''}"`,
      `"${fl.name || fl.floor_name || ''}"`,
      `"${(fl.description || '').replace(/"/g, '""')}"`,
      fl.sort_key ?? fl.sort_order ?? 0,
      `"${fl.building_name || ''}"`,
      fl.is_active ? 'Active' : 'Inactive'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Floor_Management_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsFloorOptionsOpen(false);
    notify('Daftar lantai berhasil diekspor ke CSV');
  };

  const handleToggleActiveFloor = async () => {
    if (!selectedFloorItem) return;
    try {
      if (selectedFloorItem.id && !String(selectedFloorItem.id).match(/^[0-9]+$/)) {
        await api.put(`/hotel/floors/${selectedFloorItem.id}`, {
          is_active: !selectedFloorItem.is_active
        });
      }
      setFloorsData(prev => prev.map(f => f.id === selectedFloorItem.id ? { ...f, is_active: !f.is_active } : f));
      notify(`Status lantai "${selectedFloorItem.name || selectedFloorItem.floor_name}" diubah`);
      fetchFloors();
    } catch (e: any) {
      notify(e?.message || 'Gagal memperbarui status', false);
    }
    setIsFloorOptionsOpen(false);
  };

  // Floor Canvasing State
  const [selectedCanvasFloor, setSelectedCanvasFloor] = useState('Lt. 1');
  const [canvasRooms, setCanvasRooms] = useState<any[]>(() => {
    const list: any[] = [];
    for (let fl = 1; fl <= 5; fl++) {
      for (let i = 1; i <= 20; i++) {
        const num = `${fl * 100 + i}`;
        let type = 'Standard Room';
        let size = 24;
        let bed = 'Queen Bed';
        let wing = 'Main Resort Tower (Tower A)';
        if (fl === 1) {
          type = i <= 15 ? 'Standard Room' : 'Superior Room';
          size = i <= 15 ? 24 : 30;
          bed = i <= 15 ? 'Queen Bed' : 'King Bed';
          wing = 'Tower A (Lantai 1)';
        } else if (fl === 2) {
          type = i <= 10 ? 'Standard Room' : 'Superior Room';
          size = i <= 10 ? 24 : 30;
          bed = i <= 10 ? 'Queen Bed' : 'King Bed';
          wing = 'Tower A (Lantai 2)';
        } else if (fl === 3) {
          type = i <= 10 ? 'Standard Room' : 'Superior Room';
          size = i <= 10 ? 24 : 30;
          bed = i <= 10 ? 'Queen Bed' : 'King Bed';
          wing = 'Tower A (Lantai 3)';
        } else if (fl === 4) {
          type = 'Deluxe Premier Room';
          size = 38;
          bed = 'King Bed';
          wing = 'Skyline Executive Wing (Tower B)';
        } else if (fl === 5) {
          if (i <= 5) {
            type = 'Deluxe Premier Room';
            size = 38;
            bed = 'King Bed';
          } else if (i <= 15) {
            type = 'Executive Suite';
            size = 58;
            bed = 'Super King Bed';
          } else {
            type = 'Presidential Suite';
            size = 110;
            bed = '2 King Beds';
          }
          wing = 'Lagoon Suites & Penthouse (Tower C)';
        }
        list.push({
          id: num,
          number: num,
          type,
          size,
          bed,
          floor: `Lt. ${fl}`,
          wing,
          status: 'clean',
          amenities: ['WiFi', 'AC', 'TV', 'Safe']
        });
      }
    }
    return list;
  });

  const [selectedRoomForEdit, setSelectedRoomForEdit] = useState<any>(null);

  // Drawer / Modal States for Generic CRUD
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerData, setDrawerData] = useState<any>({ name: '', code: '', description: '', price: 0, status: 'active' });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── SEASONS MODULE STATE & HANDLERS ──────────────────────────────────────────
  const [seasonsData, setSeasonsData] = useState<any[]>([]);
  const [seasonTypesData, setSeasonTypesData] = useState<any[]>([]);
  const [businessSourcesData, setBusinessSourcesData] = useState<any[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string | null>(null);
  const [isSeasonLoading, setIsSeasonLoading] = useState<boolean>(false);
  const [isSeasonSaving, setIsSeasonSaving] = useState<boolean>(false);
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState<boolean>(false);
  const [seasonEditId, setSeasonEditId] = useState<string | null>(null);

  // Search Criteria Toolbar States
  const [seasonSourceTypeFilter, setSeasonSourceTypeFilter] = useState<string>('Select');
  const [seasonSourceFilter, setSeasonSourceFilter] = useState<string>('--N/A--');
  const [seasonTypeFilter, setSeasonTypeFilter] = useState<string>('Select Season Type');
  const [seasonSearchQuery, setSeasonSearchQuery] = useState<string>('');
  const [seasonShowInactive, setSeasonShowInactive] = useState<boolean>(true);

  // Form State
  const [seasonForm, setSeasonForm] = useState<any>({
    alias: '',
    name: '',
    season_type_id: '',
    source_type: '',
    business_source_id: '',
    start_date: '',
    end_date: '',
    expiry_date: '',
    from_day_month: '',
    to_day_month: '',
    rate_multiplier: 1.0,
    flat_surcharge: 0,
    description: '',
    is_active: true
  });

  const formatDisplayDate = (dStr?: string | null) => {
    if (!dStr) return '--N/A--';
    try {
      const parts = dStr.split('-');
      if (parts.length === 3) {
        const yyyy = parts[0];
        const mm = parseInt(parts[1], 10);
        const dd = parseInt(parts[2], 10);
        return `${mm}/${dd}/${yyyy}`;
      }
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return dStr;
      return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
    } catch {
      return dStr;
    }
  };

  const computeDayMonth = (dStr?: string) => {
    if (!dStr) return '';
    try {
      const parts = dStr.split('-');
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      if (parts.length === 3) {
        const dd = parseInt(parts[2], 10);
        const mm = parseInt(parts[1], 10) - 1;
        return `${dd} - ${months[mm]}`;
      }
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return '';
      return `${d.getDate()} - ${months[d.getMonth()]}`;
    } catch {
      return '';
    }
  };

  const MONTH_OPTIONS = [
    { value: 'January', label: 'Januari' },
    { value: 'February', label: 'Februari' },
    { value: 'March', label: 'Maret' },
    { value: 'April', label: 'April' },
    { value: 'May', label: 'Mei' },
    { value: 'June', label: 'Juni' },
    { value: 'July', label: 'Juli' },
    { value: 'August', label: 'Agustus' },
    { value: 'September', label: 'September' },
    { value: 'October', label: 'Oktober' },
    { value: 'November', label: 'November' },
    { value: 'December', label: 'Desember' },
  ];

  const parseDayMonth = (dmStr?: string | null) => {
    if (!dmStr || dmStr === '--N/A--') return { day: '', month: '' };
    const parts = dmStr.trim().split(/[-\s/]+/).filter(Boolean);
    if (parts.length >= 2) {
      const d = parseInt(parts[0], 10);
      const day = !isNaN(d) && d >= 1 && d <= 31 ? String(d) : '';
      const mStr = parts.slice(1).join(' ').toLowerCase();
      const found = MONTH_OPTIONS.find(m => 
        m.value.toLowerCase() === mStr || 
        m.label.toLowerCase() === mStr ||
        m.value.toLowerCase().startsWith(mStr.slice(0, 3)) ||
        m.label.toLowerCase().startsWith(mStr.slice(0, 3))
      );
      return { day, month: found ? found.value : '' };
    } else if (parts.length === 1) {
      const d = parseInt(parts[0], 10);
      if (!isNaN(d) && d >= 1 && d <= 31) return { day: String(d), month: '' };
    }
    return { day: '', month: '' };
  };

  const handleDayMonthChange = (
    field: 'from_day_month' | 'to_day_month',
    part: 'day' | 'month',
    val: string
  ) => {
    const current = parseDayMonth(seasonForm[field]);
    const newDay = part === 'day' ? val : current.day;
    const newMonth = part === 'month' ? val : current.month;

    if (!newDay && !newMonth) {
      setSeasonForm((prev: any) => ({ ...prev, [field]: '' }));
    } else {
      const dayStr = newDay || '1';
      const monthStr = newMonth || 'January';
      setSeasonForm((prev: any) => ({ ...prev, [field]: `${dayStr} - ${monthStr}` }));
    }
  };

  const fetchSeasons = useCallback(async () => {
    setIsSeasonLoading(true);
    try {
      const params = new URLSearchParams();
      if (seasonSourceTypeFilter && seasonSourceTypeFilter !== 'Select' && seasonSourceTypeFilter !== 'all') {
        params.set('source_type', seasonSourceTypeFilter);
      }
      if (seasonSourceFilter && seasonSourceFilter !== '--N/A--' && seasonSourceFilter !== 'all') {
        params.set('business_source_id', seasonSourceFilter);
      }
      if (seasonTypeFilter && seasonTypeFilter !== 'Select Season Type' && seasonTypeFilter !== 'all') {
        params.set('season_type_id', seasonTypeFilter);
      }
      if (seasonSearchQuery.trim()) {
        params.set('search', seasonSearchQuery.trim());
      }

      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/hotel-config/seasons${q}`);
      if (res) {
        setSeasonsData(res.seasons || []);
        setSeasonTypesData(res.season_types || []);
        setBusinessSourcesData(res.business_sources || []);
        if (res.seasons && res.seasons.length > 0) {
          setSelectedSeasonId(prev => (res.seasons.some((s: any) => s.id === prev) ? prev : res.seasons[0].id));
        } else {
          setSelectedSeasonId(null);
        }
      }
    } catch (e) {
      console.error('Error fetching seasons:', e);
    } finally {
      setIsSeasonLoading(false);
    }
  }, [seasonSourceTypeFilter, seasonSourceFilter, seasonTypeFilter, seasonSearchQuery]);

  useEffect(() => {
    if (section === 'seasons') {
      fetchSeasons();
    }
  }, [section, fetchSeasons]);

  const filteredSeasons = useMemo(() => {
    return seasonsData.filter((s: any) => {
      if (!seasonShowInactive && s.is_active === false) return false;
      return true;
    });
  }, [seasonsData, seasonShowInactive]);

  const handleOpenNewSeason = () => {
    setSeasonEditId(null);
    const today = new Date().toISOString().split('T')[0];
    setSeasonForm({
      alias: '',
      name: '',
      season_type_id: seasonTypesData[0]?.id || '',
      source_type: '',
      business_source_id: '',
      start_date: today,
      end_date: '',
      expiry_date: '',
      from_day_month: computeDayMonth(today),
      to_day_month: '',
      rate_multiplier: 1.0,
      flat_surcharge: 0,
      description: '',
      is_active: true
    });
    setIsSeasonModalOpen(true);
  };

  const handleOpenEditSeason = (item?: any) => {
    const target = item || seasonsData.find(s => s.id === selectedSeasonId);
    if (!target) {
      notify('Pilih baris season terlebih dahulu', false);
      return;
    }
    setSeasonEditId(target.id);
    setSeasonForm({
      alias: target.alias || '',
      name: target.name || '',
      season_type_id: target.season_type_id || '',
      source_type: target.source_type !== '--N/A--' ? (target.source_type || '') : '',
      business_source_id: target.business_source_id !== '--N/A--' ? (target.business_source_id || '') : '',
      start_date: target.start_date || '',
      end_date: target.end_date || '',
      expiry_date: target.expiry_date || '',
      from_day_month: target.from_day_month !== '--N/A--' ? target.from_day_month : '',
      to_day_month: target.to_day_month !== '--N/A--' ? target.to_day_month : '',
      rate_multiplier: target.rate_multiplier ?? 1.0,
      flat_surcharge: target.flat_surcharge ?? 0,
      description: target.description || '',
      is_active: target.is_active ?? true
    });
    setIsSeasonModalOpen(true);
  };

  const handleSaveSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonForm.name.trim()) {
      notify('Nama season wajib diisi', false);
      return;
    }
    if (!seasonForm.start_date) {
      notify('Start Date wajib diisi', false);
      return;
    }

    setIsSeasonSaving(true);
    try {
      const payload: any = {
        alias: seasonForm.alias ? seasonForm.alias.trim().toUpperCase() : null,
        name: seasonForm.name.trim(),
        season_type_id: seasonForm.season_type_id || null,
        source_type: seasonForm.source_type || null,
        business_source_id: seasonForm.business_source_id || null,
        start_date: seasonForm.start_date,
        end_date: seasonForm.end_date || null,
        expiry_date: seasonForm.expiry_date || null,
        from_day_month: seasonForm.from_day_month || computeDayMonth(seasonForm.start_date) || null,
        to_day_month: seasonForm.to_day_month || (seasonForm.end_date ? computeDayMonth(seasonForm.end_date) : null),
        rate_multiplier: Number(seasonForm.rate_multiplier) || 1.0,
        flat_surcharge: Number(seasonForm.flat_surcharge) || 0,
        description: seasonForm.description || null,
        is_active: seasonForm.is_active
      };

      if (seasonEditId) {
        await api.put(`/hotel-config/seasons/${seasonEditId}`, payload);
        notify('Data season berhasil diperbarui!');
      } else {
        await api.post('/hotel-config/seasons', payload);
        notify('Season baru berhasil ditambahkan!');
      }

      setIsSeasonModalOpen(false);
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify(e?.message || 'Gagal menyimpan season', false);
    } finally {
      setIsSeasonSaving(false);
    }
  };

  const handleDeleteSeason = async (id: string, sName: string) => {
    if (!confirm(`Hapus konfigurasi season "${sName}"?`)) return;
    try {
      await api.delete(`/hotel-config/seasons/${id}`);
      notify(`Season "${sName}" berhasil dihapus.`);
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify(e?.message || 'Gagal menghapus season', false);
    }
  };

  const handleSeedSampleSeasons = async () => {
    try {
      await api.post('/hotel-config/seasons/seed-samples', {});
      notify('Sampel season (XMAS, NEWYR, WNTR) berhasil ditambahkan!');
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify('Gagal memuat sampel season', false);
    }
  };

  return (
    <div className="erp-page">
      {/* ── TOAST NOTIFICATION ────────────────────────────────────────── */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── TOPBAR (Sticky at top, 64px) ─────────────────────────────────── */}
      <header className="erp-topbar">
        {section === 'property-info' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(37, 99, 235, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--brand, #2563eb)',
                flexShrink: 0
              }}>
                <Building2 size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 16, fontWeight: 800 }}>{propertyForm.name || 'Royal Heritage Resort & Spa Bali'}</span>
                  {propertyForm.is_main_branch && (
                    <span className="chip chip-primary" style={{ fontSize: 10, padding: '2px 8px' }}>Cabang Utama</span>
                  )}
                  <span className="chip chip-info" style={{ fontSize: 10, textTransform: 'uppercase', padding: '2px 8px' }}>
                    {propertyForm.hospitality_type || 'RESORT'}
                  </span>
                  {propertyForm.star_rating ? (
                    <span style={{ fontSize: 11 }}>{'⭐'.repeat(propertyForm.star_rating)}</span>
                  ) : null}
                </div>
                <div className="erp-topbar-sub" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <span>Kode Properti: <strong style={{ color: 'var(--text-primary)' }}>{propertyForm.code || '-'}</strong></span>
                  <span>&middot;</span>
                  <span>ID Database: <code style={{ fontSize: 10.5, background: 'var(--surface-hover)', padding: '1px 5px', borderRadius: 4 }}>{activeBranchId || propertyForm.id || '-'}</code></span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button 
                className="erp-btn erp-btn-primary"
                onClick={handleSaveProperty}
                disabled={isSavingProperty}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Save size={14} />
                <span>{isSavingProperty ? 'Menyimpan...' : 'Simpan Profil Properti'}</span>
              </button>
            </div>
          </>
        ) : section === 'towers' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(37, 99, 235, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--brand, #2563eb)'
              }}>
                <Building2 size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Tower / Gedung Master</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                    Building &amp; Tower Setup
                  </span>
                </div>
                <div className="erp-topbar-sub">
                  Master Data Gedung, Wing, Cluster &amp; Kompleks Properti &middot; {filteredTowers.length} record
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Options Dropdown */}
              <div style={{ position: 'relative' }} ref={towerOptionsRef}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsTowerOptionsOpen(prev => !prev)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  title="Opsi Tambahan"
                >
                  <MoreHorizontal size={14} />
                  <span>Options</span>
                  <ChevronDown size={13} />
                </button>

                {isTowerOptionsOpen && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 6,
                    width: 200,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    zIndex: 1000,
                    overflow: 'hidden',
                    padding: '4px 0'
                  }}>
                    <button
                      type="button"
                      onClick={handleExportTowersCSV}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Download size={14} color="var(--brand)" />
                      <span>Export ke CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { window.print(); setIsTowerOptionsOpen(false); }}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Printer size={14} color="var(--text-sub)" />
                      <span>Cetak Daftar</span>
                    </button>
                    {selectedTowerItem && (
                      <button
                        type="button"
                        onClick={handleToggleActiveTower}
                        style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', borderTop: '1px solid var(--border)', fontSize: 12.5, color: selectedTowerItem.is_active ? '#ef4444' : '#16a34a', cursor: 'pointer', textAlign: 'left' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      >
                        <Shield size={14} />
                        <span>Set {selectedTowerItem.is_active ? 'Nonaktif' : 'Aktif'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Tambah Tower */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleOpenNewTower}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
                title="Tambah Tower / Gedung Baru"
              >
                <Plus size={14} />
                <span>Tambah Tower</span>
              </button>

              {/* Refresh Icon */}
              <button
                type="button"
                className="erp-btn-icon"
                onClick={fetchTowers}
                title="Muat Ulang Data Tower (Refresh)"
                style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </>
        ) : section === 'floors' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(37, 99, 235, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--brand, #2563eb)'
              }}>
                <Layers size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Floor Management</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                    Floor List / Section List
                  </span>
                </div>
                <div className="erp-topbar-sub">
                  Master Data Lantai, Seksi &amp; Blok Gedung &middot; {filteredFloors.length} record
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Options Dropdown */}
              <div style={{ position: 'relative' }} ref={floorOptionsRef}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsFloorOptionsOpen(prev => !prev)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  title="Opsi Tambahan"
                >
                  <MoreHorizontal size={14} />
                  <span>Options</span>
                  <ChevronDown size={13} />
                </button>

                {isFloorOptionsOpen && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 6,
                    width: 200,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    zIndex: 1000,
                    overflow: 'hidden',
                    padding: '4px 0'
                  }}>
                    <button
                      type="button"
                      onClick={handleExportFloorsCSV}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Download size={14} color="var(--brand)" />
                      <span>Export ke CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { window.print(); setIsFloorOptionsOpen(false); }}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Printer size={14} color="var(--text-sub)" />
                      <span>Cetak Daftar</span>
                    </button>
                    {selectedFloorItem && (
                      <button
                        type="button"
                        onClick={handleToggleActiveFloor}
                        style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', borderTop: '1px solid var(--border)', fontSize: 12.5, color: selectedFloorItem.is_active ? '#ef4444' : '#16a34a', cursor: 'pointer', textAlign: 'left' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      >
                        <Shield size={14} />
                        <span>Set {selectedFloorItem.is_active ? 'Nonaktif' : 'Aktif'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Tambah Lantai */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleOpenNewFloor}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
                title="Tambah Lantai Baru"
              >
                <Plus size={14} />
                <span>Tambah Lantai</span>
              </button>

              {/* Refresh Icon */}
              <button
                type="button"
                className="erp-btn-icon"
                onClick={fetchFloors}
                title="Muat Ulang Data Lantai (Refresh)"
                style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </>
        ) : section === 'linear-tariff' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(16, 185, 129, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981'
              }}>
                <DollarSign size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Master Data Linear Rate Type Configuration</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                    Tariff Operation
                  </span>
                </div>
                <div className="erp-topbar-sub">
                  Tarif linear berdasarkan okupansi orang (Single, Double, Triple Occupancy)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Options Dropdown */}
              <div style={{ position: 'relative' }} ref={linearOptionsRef}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsLinearOptionsOpen(prev => !prev)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  title="Opsi Tambahan"
                >
                  <MoreHorizontal size={14} />
                  <span>Options</span>
                  <ChevronDown size={13} />
                </button>

                {isLinearOptionsOpen && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 6,
                    width: 200,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    zIndex: 1000,
                    overflow: 'hidden',
                    padding: '4px 0'
                  }}>
                    <button
                      type="button"
                      onClick={() => { notify('Export CSV berhasil!'); setIsLinearOptionsOpen(false); }}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Download size={14} color="var(--brand)" />
                      <span>Export ke CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { window.print(); setIsLinearOptionsOpen(false); }}
                      style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <Printer size={14} color="var(--text-sub)" />
                      <span>Cetak Daftar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Tambah Linear Tariff */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setIsDrawerOpen(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
                title="Tambah Konfigurasi Linear Rate Type"
              >
                <Plus size={14} />
                <span>Tambah Linear Rate</span>
              </button>

              {/* Refresh */}
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => notify('Data linear tariff diperbarui!')}
                title="Muat Ulang Data (Refresh)"
                style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </>
        ) : section === 'seasons' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(59, 130, 246, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#3b82f6'
              }}>
                <Calendar size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>Master Data · Seasons</span>
                  <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 5 }}>
                    Tarif &amp; Pajak
                  </span>
                </div>
                <div className="erp-topbar-sub" style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  Periode musim &amp; penyesuaian tarif kamar
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Seed Contoh */}
              <button
                type="button"
                className="erp-btn"
                onClick={handleSeedSampleSeasons}
                title="Seed Data Season Indonesia (Mulai 2024 s/d Sekarang)"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34 }}
              >
                <Shuffle size={13} />
                <span>Seed Data Indonesia</span>
              </button>

              {/* Tambah Season */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleOpenNewSeason}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
                title="Tambah Konfigurasi Season Baru"
              >
                <Plus size={14} />
                <span>Tambah Season</span>
              </button>

              {/* Refresh */}
              <button
                type="button"
                className="erp-btn-icon"
                onClick={fetchSeasons}
                title="Muat Ulang Data Season (Refresh)"
                style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RefreshCw size={14} className={isSeasonLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'rgba(37, 99, 235, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--brand, #2563eb)'
              }}>
                <IconComponent size={20} />
              </div>
              <div>
                <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{meta.title}</span>
                </div>
                <div className="erp-topbar-sub">
                  Hotel Configuration &middot; {meta.category} &middot; {meta.desc}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="erp-btn" onClick={() => notify('Data berhasil diperbarui!')} title="Refresh Data">
                <RefreshCw size={14} />
                <span>Refresh</span>
              </button>
              <button className="erp-btn erp-btn-primary" onClick={() => setIsDrawerOpen(true)}>
                <Plus size={14} />
                <span>Tambah Data</span>
              </button>
            </div>
          </>
        )}
      </header>

      {/* ── SCROLLABLE CONTENT AREA ────────────────────────────────────── */}
      <main
        className="erp-scroll"
        style={{
          padding: (section === 'towers' || section === 'floors' || section === 'seasons') ? 0 : 18,
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          height: 'calc(100vh - 64px)',
          overflow: (section === 'towers' || section === 'floors' || section === 'seasons') ? 'hidden' : 'auto'
        }}
      >

        {/* 1. PROPERTY INFORMATION VIEW */}
        {section === 'property-info' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* ── PROPERTY DETAIL CARD ── */}
            <div className="erp-card">

              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* 1. Profil & Identitas Properti */}
                <div>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Building2 size={15} style={{ color: 'var(--brand)' }} />
                    Profil & Klasifikasi Industri Hospitality
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                    <div className="erp-field">
                      <label className="erp-label">Nama Properti *</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.name} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, name: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kode Singkatan Properti</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        placeholder="e.g. RH-BALI"
                        value={propertyForm.code} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, code: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Unit Usaha Hospitality</label>
                      <select 
                        className="erp-select" 
                        value={propertyForm.hospitality_type || 'hotel'} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, hospitality_type: e.target.value })}
                      >
                        {HOSPITALITY_TYPES.map(ht => (
                          <option key={ht.value} value={ht.value}>{ht.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Klasifikasi Bintang / Rating</label>
                      <select 
                        className="erp-select" 
                        value={propertyForm.star_rating ?? 5} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, star_rating: parseInt(e.target.value) })}
                      >
                        <option value={5}>⭐⭐⭐⭐⭐ (5 Bintang / Luxury Resort)</option>
                        <option value={4}>⭐⭐⭐⭐ (4 Bintang / First Class)</option>
                        <option value={3}>⭐⭐⭐ (3 Bintang / Midscale)</option>
                        <option value={2}>⭐⭐ (2 Bintang / Economy)</option>
                        <option value={1}>⭐ (1 Bintang / Budget)</option>
                        <option value={0}>Non-Bintang / Boutique / Diamond</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Brand / Grup Perhotelan</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        placeholder="e.g. Royal Heritage Hotels"
                        value={propertyForm.brand} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, brand: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nomor Izin TDUP / NIB Usaha Pariwisata</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        placeholder="e.g. TDUP/551.1/0492/DISPAR/2024"
                        value={propertyForm.tdup_license} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, tdup_license: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">NPWP / NPWPD (Pajak Hotel PB1)</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        placeholder="e.g. 01.234.567.8-901.000"
                        value={propertyForm.npwp || ''} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, npwp: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Lokasi, Alamat & Koordinat */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={15} style={{ color: '#ef4444' }} />
                    Lokasi, Alamat & Kontak Resmi
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Alamat Lengkap</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.address} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, address: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Telepon Call Center / Front Desk</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.phone} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Email Reservasi & Tamu</label>
                      <input 
                        type="email" 
                        className="erp-input" 
                        value={propertyForm.email} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, email: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Website Resmi Properti</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.website} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, website: e.target.value })}
                      />
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label" htmlFor="payment-accounts">Rekening Pembayaran (tercetak di folio dan tagihan)</label>
                      <textarea
                        id="payment-accounts"
                        className="erp-input"
                        rows={3}
                        maxLength={500}
                        style={{ height: 'auto', resize: 'vertical' }}
                        placeholder="Satu rekening per baris: nama bank, nomor rekening, atas nama"
                        value={propertyForm.payment_accounts || ''}
                        onChange={(e) => setPropertyForm({ ...propertyForm, payment_accounts: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Zona Waktu Operasional</label>
                      <select 
                        className="erp-select" 
                        value={propertyForm.timezone || 'Asia/Jakarta'} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, timezone: e.target.value })}
                      >
                        <option value="Asia/Jakarta">WIB (Waktu Indonesia Barat - Jakarta)</option>
                        <option value="Asia/Makassar">WITA (Waktu Indonesia Tengah - Bali)</option>
                        <option value="Asia/Jayapura">WIT (Waktu Indonesia Timur - Papua)</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Latitude (GPS)</label>
                      <input 
                        type="number" 
                        step="any"
                        className="erp-input" 
                        placeholder="-8.6631"
                        value={propertyForm.latitude ?? ''} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, latitude: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Longitude (GPS)</label>
                      <input 
                        type="number" 
                        step="any"
                        className="erp-input" 
                        placeholder="115.1384"
                        value={propertyForm.longitude ?? ''} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, longitude: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Kapasitas & Standar Operasional Tamu */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={15} style={{ color: '#10b981' }} />
                    Standar Operasional Check-in & Kapasitas Tamu
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
                    <div className="erp-field">
                      <label className="erp-label">Waktu Check-in</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.check_in_time} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, check_in_time: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Waktu Check-out</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        value={propertyForm.check_out_time} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, check_out_time: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Jumlah Lantai Gedung</label>
                      <input 
                        type="number" 
                        className="erp-input" 
                        value={propertyForm.total_floors} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, total_floors: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Total Unit Kamar / Keys</label>
                      <input 
                        type="number" 
                        className="erp-input" 
                        value={propertyForm.total_rooms} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, total_rooms: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kapasitas Tamu (Pax)</label>
                      <input 
                        type="number" 
                        className="erp-input" 
                        value={propertyForm.max_guests_capacity} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, max_guests_capacity: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Jumlah Meja (Khusus Resto)</label>
                      <input 
                        type="number" 
                        className="erp-input" 
                        value={propertyForm.table_count} 
                        onChange={(e) => setPropertyForm({ ...propertyForm, table_count: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── MODAL TAMBAH PROPERTI BARU ── */}
            {showAddPropertyModal && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10000,
                padding: 20
              }}>
                <div className="erp-card" style={{ maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
                  <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Building2 size={18} style={{ color: 'var(--brand)' }} />
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Tambah Unit Properti Hospitality Baru</h3>
                    </div>
                    <button type="button" className="erp-modal-close" onClick={() => setShowAddPropertyModal(false)} title="Tutup Modal">
                      <X size={16} />
                    </button>
                  </div>
                  <form onSubmit={handleCreateProperty} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Nama Properti *</label>
                        <input 
                          type="text" 
                          required
                          className="erp-input" 
                          placeholder="e.g. Royal Heritage Villa Ubud"
                          value={newPropForm.name} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, name: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Kode Properti *</label>
                        <input 
                          type="text" 
                          required
                          className="erp-input" 
                          placeholder="e.g. RH-UBD"
                          value={newPropForm.code} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, code: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Jenis Properti</label>
                        <select 
                          className="erp-select" 
                          value={newPropForm.hospitality_type} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, hospitality_type: e.target.value })}
                        >
                          {HOSPITALITY_TYPES.map(ht => (
                            <option key={ht.value} value={ht.value}>{ht.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Klasifikasi Bintang</label>
                        <select 
                          className="erp-select" 
                          value={newPropForm.star_rating} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, star_rating: parseInt(e.target.value) })}
                        >
                          <option value={5}>⭐⭐⭐⭐⭐ (5 Bintang)</option>
                          <option value={4}>⭐⭐⭐⭐ (4 Bintang)</option>
                          <option value={3}>⭐⭐⭐ (3 Bintang)</option>
                          <option value={2}>⭐⭐ (2 Bintang)</option>
                          <option value={1}>⭐ (1 Bintang)</option>
                          <option value={0}>Non-Bintang / Boutique</option>
                        </select>
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Alamat Lengkap</label>
                      <input 
                        type="text" 
                        className="erp-input" 
                        placeholder="Alamat properti..."
                        value={newPropForm.address} 
                        onChange={(e) => setNewPropForm({ ...newPropForm, address: e.target.value })}
                      />
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Telepon</label>
                        <input 
                          type="text" 
                          className="erp-input" 
                          placeholder="No telepon..."
                          value={newPropForm.phone} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, phone: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Email</label>
                        <input 
                          type="email" 
                          className="erp-input" 
                          placeholder="Email kontak..."
                          value={newPropForm.email} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, email: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Jumlah Lantai</label>
                        <input 
                          type="number" 
                          className="erp-input" 
                          value={newPropForm.total_floors} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, total_floors: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Total Kamar / Unit</label>
                        <input 
                          type="number" 
                          className="erp-input" 
                          value={newPropForm.total_rooms} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, total_rooms: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Kapasitas Pax</label>
                        <input 
                          type="number" 
                          className="erp-input" 
                          value={newPropForm.max_guests_capacity} 
                          onChange={(e) => setNewPropForm({ ...newPropForm, max_guests_capacity: e.target.value })}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                      <button type="button" className="erp-btn" onClick={() => setShowAddPropertyModal(false)}>
                        Batal
                      </button>
                      <button type="submit" className="erp-btn erp-btn-primary">
                        <Save size={14} />
                        <span>Simpan Properti</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 1.5. TOWER / GEDUNG MASTER VIEW (PMS STANDARD) */}
        {section === 'towers' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
            {/* ── AREA SEARCH CRITERIA (FLUSH TOP) ── */}
            <div style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
                <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  Tower / Building:
                </label>
                <div style={{ position: 'relative', flex: 1, maxWidth: 460 }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input
                    className="erp-input"
                    style={{ paddingLeft: 32, fontSize: 13, height: 34 }}
                    placeholder="Filter berdasarkan alias, nama gedung, tipe atau keterangan..."
                    value={towerSearch}
                    onChange={e => setTowerSearch(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  userSelect: 'none',
                  padding: '0 12px',
                  height: 34,
                  borderRadius: 6,
                  background: towerShowInactive ? 'var(--brand-light)' : 'var(--surface-hover)',
                  border: towerShowInactive ? '1px solid var(--brand)' : '1px solid var(--border)'
                }}>
                  <input
                    type="checkbox"
                    checked={towerShowInactive}
                    onChange={e => setTowerShowInactive(e.target.checked)}
                    style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
                  />
                  <span>Show Inactive</span>
                </label>

                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => {}}
                  title="Cari Tower"
                  style={{ height: 34, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}
                >
                  <Search size={14} color="var(--brand)" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* ── DATA TABLE GRID (FLUSH ZERO GAP, STICKY THEAD & TFOOT) ── */}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', background: 'var(--surface)' }}>
              <div style={{
                padding: '8px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  <Building2 size={14} color="var(--brand)" />
                  <span>Tower Management &middot; Building / Tower List ({filteredTowers.length})</span>
                </div>
                {selectedTowerItem && (
                  <div style={{ fontSize: 11.5, color: 'var(--brand)', fontWeight: 600 }}>
                    Terpilih: <strong style={{ fontFamily: 'monospace' }}>{selectedTowerItem.alias}</strong> - {selectedTowerItem.name}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, overflow: 'auto', minHeight: 0, margin: 0, padding: 0, position: 'relative' }}>
                <table className="erp-table" style={{ margin: 0, borderCollapse: 'collapse', width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ width: 100 }}>Alias</th>
                      <th style={{ width: 220 }}>Nama Gedung / Tower</th>
                      <th style={{ width: 160 }}>Tipe Bangunan</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Total Lantai</th>
                      <th>Keterangan / Fasilitas</th>
                      <th style={{ width: 80, textAlign: 'center' }}>Sort Key</th>
                      <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTowers.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                          {towerShowInactive
                            ? 'Tidak ada data tower yang sesuai kriteria pencarian.'
                            : 'Tidak ada tower aktif. Centang "Show Inactive" untuk melihat semua data.'}
                        </td>
                      </tr>
                    ) : (
                      filteredTowers.map((tw: any) => {
                        const isSelected = selectedTowerId === tw.id;
                        const isInactive = tw.is_active === false;

                        return (
                          <tr
                            key={tw.id}
                            onClick={() => setSelectedTowerId(tw.id)}
                            style={{
                              cursor: 'pointer',
                              background: isSelected ? 'var(--brand-light)' : undefined,
                              borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent',
                              opacity: isInactive ? 0.55 : 1
                            }}
                          >
                            {/* Alias */}
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '3px 8px',
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 800,
                                fontFamily: 'monospace',
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)',
                                color: 'var(--brand)'
                              }}>
                                {tw.alias || '-'}
                              </span>
                            </td>

                            {/* Name */}
                            <td>
                              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                                {tw.name}
                              </div>
                              {isInactive && (
                                <span style={{ fontSize: 10, color: '#ef4444', fontWeight: 600 }}>
                                  (Nonaktif)
                                </span>
                              )}
                            </td>

                            {/* Tower Type */}
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 600,
                                background: 'rgba(37, 99, 235, 0.08)',
                                color: 'var(--brand)',
                                border: '1px solid rgba(37, 99, 235, 0.2)'
                              }}>
                                {tw.tower_type || 'Main Building'}
                              </span>
                            </td>

                            {/* Total Floors */}
                            <td style={{ textAlign: 'center' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '2px 8px',
                                borderRadius: 12,
                                fontSize: 11.5,
                                fontWeight: 700,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)'
                              }}>
                                <Layers size={11} color="var(--brand)" />
                                {tw.total_floors || tw.floors_count || 1} Lt
                              </span>
                            </td>

                            {/* Description */}
                            <td style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 320 }}>
                              {tw.description || '-'}
                            </td>

                            {/* Sort Key */}
                            <td style={{ textAlign: 'center', fontFamily: 'monospace', fontWeight: 700 }}>
                              {tw.sort_key ?? tw.sort_order ?? 0}
                            </td>

                            {/* Actions (Row-level Edit & Delete) */}
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <button
                                  type="button"
                                  className="erp-btn-icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenEditTower(tw);
                                  }}
                                  title="Edit Tower"
                                  style={{ width: 28, height: 28, color: 'var(--brand)' }}
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="erp-btn-icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteTower(tw);
                                  }}
                                  title="Hapus Tower"
                                  style={{ width: 28, height: 28, color: '#ef4444' }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Status Footer */}
              <div style={{
                position: 'sticky',
                bottom: 0,
                zIndex: 20,
                padding: '9px 16px',
                borderTop: '1px solid var(--border)',
                boxShadow: '0 -1px 0 var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--surface)',
                fontSize: 12,
                color: 'var(--text-faint)',
                flexShrink: 0
              }}>
                <span>
                  Menampilkan <strong>{filteredTowers.length}</strong> dari <strong>{towersData.length}</strong> tower properti
                </span>
                <span style={{ fontSize: 11, fontFamily: 'monospace' }}>
                  Master Setup Tower &middot; Anvieo PMS
                </span>
              </div>
            </div>

            {/* ── MODAL CREATE / EDIT TOWER ── */}
            {isTowerModalOpen && (
              <div style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                background: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16
              }}>
                <div style={{
                  background: 'var(--surface)',
                  borderRadius: 12,
                  width: '100%',
                  maxWidth: 520,
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
                  border: '1px solid var(--border)',
                  overflow: 'hidden'
                }}>
                  <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Building2 size={16} color="var(--brand)" />
                      <span className="erp-modal-title">
                        {towerEditId ? 'Edit Data Tower / Gedung' : 'Tambah Tower / Gedung Baru'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="erp-modal-close"
                      onClick={() => setIsTowerModalOpen(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <form onSubmit={handleSaveTower}>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {/* Row 1: Alias & Sort Key */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Alias (Kode Tower / Singkatan) *</label>
                          <input
                            className="erp-input"
                            placeholder="Contoh: MRT, SKY, LAG, T1"
                            value={towerForm.alias}
                            onChange={e => setTowerForm({ ...towerForm, alias: e.target.value.toUpperCase() })}
                            maxLength={10}
                            style={{ fontFamily: 'monospace', fontWeight: 700 }}
                            required
                          />
                          <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                            Kode singkatan unik gedung (maks. 10 karakter).
                          </span>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Sort Key</label>
                          <StepperInput
                            value={towerForm.sort_key}
                            onChange={val => setTowerForm({ ...towerForm, sort_key: val })}
                            min={0}
                            max={999}
                          />
                          <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                            Urutan tampil tower.
                          </span>
                        </div>
                      </div>

                      {/* Row 2: Name */}
                      <div className="erp-field">
                        <label className="erp-label">Nama Tower / Gedung / Blok *</label>
                        <input
                          className="erp-input"
                          placeholder="Contoh: Main Resort Tower, Skyline Wing, Lagoon Area"
                          value={towerForm.name}
                          onChange={e => setTowerForm({ ...towerForm, name: e.target.value })}
                          required
                        />
                      </div>

                      {/* Row 3: Tower Type & Total Floors */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Tipe Bangunan / Area</label>
                          <select
                            className="erp-select"
                            value={towerForm.tower_type}
                            onChange={e => setTowerForm({ ...towerForm, tower_type: e.target.value })}
                          >
                            <option value="Main Building">Main Building (Gedung Utama)</option>
                            <option value="Annex">Annex / Wing Tambahan</option>
                            <option value="Villa Block">Villa Block / Kompleks Villa</option>
                            <option value="Resort Wing">Resort Wing</option>
                            <option value="Condotel Tower">Condotel Tower</option>
                            <option value="Cluster">Cluster / Pavilion</option>
                          </select>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Jumlah Lantai</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            className="erp-input"
                            value={towerForm.total_floors}
                            onChange={e => setTowerForm({ ...towerForm, total_floors: parseInt(e.target.value, 10) || 1 })}
                          />
                        </div>
                      </div>

                      {/* Row 4: Description */}
                      <div className="erp-field">
                        <label className="erp-label">Description (Keterangan Fasilitas &amp; Area)</label>
                        <textarea
                          className="erp-input"
                          rows={3}
                          style={{ height: 'auto', paddingTop: 8 }}
                          placeholder="Contoh: Gedung utama 4 lantai hotel, lobby, front desk, restoran & kamar 101-412..."
                          value={towerForm.description}
                          onChange={e => setTowerForm({ ...towerForm, description: e.target.value })}
                        />
                      </div>

                      {/* Status Aktif & Beroperasi */}
                      <div style={{
                        padding: '12px 14px',
                        borderRadius: 8,
                        background: !towerForm.is_active ? 'rgba(239, 68, 68, 0.05)' : 'var(--surface-hover)',
                        border: !towerForm.is_active ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        transition: 'all 0.2s ease'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, fontWeight: 700, userSelect: 'none' }}>
                            <input
                              type="checkbox"
                              checked={towerForm.is_active}
                              onChange={e => setTowerForm({ ...towerForm, is_active: e.target.checked })}
                              style={{ accentColor: towerForm.is_active ? 'var(--brand)' : '#ef4444', width: 17, height: 17, cursor: 'pointer' }}
                            />
                            <span style={{ color: towerForm.is_active ? 'var(--text-main)' : '#ef4444' }}>
                              Tower Aktif &amp; Beroperasi
                            </span>
                          </label>
                          {!towerForm.is_active && (
                            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', fontWeight: 800 }}>
                              NONAKTIF
                            </span>
                          )}
                        </div>

                        {/* Validation & Warning Cascade Banner when unchecked */}
                        {!towerForm.is_active && (
                          <div style={{
                            display: 'flex',
                            gap: 10,
                            padding: '10px 12px',
                            background: 'rgba(239, 68, 68, 0.08)',
                            borderRadius: 6,
                            borderLeft: '4px solid #ef4444',
                            fontSize: 12,
                            lineHeight: 1.5,
                            color: 'var(--text-main)'
                          }}>
                            <AlertTriangle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                            <div>
                              <div style={{ fontWeight: 800, color: '#ef4444', marginBottom: 2 }}>
                                Peringatan: Seluruh Operasional Tower Akan Dinonaktifkan
                              </div>
                              <div style={{ color: 'var(--text-sub)' }}>
                                Menghilangkan centang status beroperasi akan otomatis <strong>me-nonaktifkan (disable) seluruh lantai di Floor Management</strong>, tata letak kamar, dan tarif kamar pada tower ini. Unit kamar di gedung ini tidak dapat dipesan tamu.
                              </div>
                              {towerEditId && (
                                <div style={{ marginTop: 6, fontWeight: 600, color: '#dc2626', fontSize: 11.5 }}>
                                  ⚠️ Terdeteksi {floorsData.filter(f => f.building_name === (selectedTowerItem?.name || towerForm.name) || f.building_name === towerForm.alias).length} lantai terhubung yang akan ikut dinonaktifkan.
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={() => setIsTowerModalOpen(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="erp-btn erp-btn-primary"
                        disabled={isTowerSaving}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <Save size={14} />
                        <span>{isTowerSaving ? 'Menyimpan...' : (towerEditId ? 'Perbarui Data Tower' : 'Simpan Tower Baru')}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. FLOOR MANAGEMENT VIEW (PMS STANDARD) */}
        {section === 'floors' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
            {/* ── AREA SEARCH CRITERIA (FLUSH TOP) ── */}
            <div style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
                <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  Floor / Section:
                </label>
                <div style={{ position: 'relative', flex: 1, maxWidth: 460 }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input
                    className="erp-input"
                    style={{ paddingLeft: 32, fontSize: 13, height: 34 }}
                    placeholder="Filter berdasarkan alias, nama lantai, atau fasilitas..."
                    value={floorSearch}
                    onChange={e => setFloorSearch(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  userSelect: 'none',
                  padding: '0 12px',
                  height: 34,
                  borderRadius: 6,
                  background: floorShowInactive ? 'var(--brand-light)' : 'var(--surface-hover)',
                  border: floorShowInactive ? '1px solid var(--brand)' : '1px solid var(--border)'
                }}>
                  <input
                    type="checkbox"
                    checked={floorShowInactive}
                    onChange={e => setFloorShowInactive(e.target.checked)}
                    style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
                  />
                  <span>Show Inactive</span>
                </label>

                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => {}}
                  title="Cari Lantai"
                  style={{ height: 34, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}
                >
                  <Search size={14} color="var(--brand)" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* ── DATA TABLE GRID (FLUSH ZERO GAP, STICKY THEAD & TFOOT) ── */}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', background: 'var(--surface)' }}>
              <div style={{
                padding: '8px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  <Layers size={14} color="var(--brand)" />
                  <span>Floor Management &middot; Floor List / Section List ({filteredFloors.length})</span>
                </div>
                {selectedFloorItem && (
                  <div style={{ fontSize: 11.5, color: 'var(--brand)', fontWeight: 600 }}>
                    Terpilih: <strong style={{ fontFamily: 'monospace' }}>{selectedFloorItem.alias}</strong> - {selectedFloorItem.name || selectedFloorItem.floor_name}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, overflow: 'auto', minHeight: 0, margin: 0, padding: 0, position: 'relative' }}>
                <table className="erp-table" style={{ margin: 0, borderCollapse: 'collapse', width: '100%' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 20 }}>
                    <tr>
                      <th style={{ width: 110, position: 'sticky', top: 0, zIndex: 20 }}>Alias</th>
                      <th style={{ width: 220, position: 'sticky', top: 0, zIndex: 20 }}>Name</th>
                      <th style={{ position: 'sticky', top: 0, zIndex: 20 }}>Description</th>
                      <th style={{ width: 80, textAlign: 'center', position: 'sticky', top: 0, zIndex: 20 }}>Sort Key</th>
                      <th style={{ width: 90, textAlign: 'center', position: 'sticky', top: 0, zIndex: 20 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFloors.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                          {floorShowInactive
                            ? 'Tidak ada data lantai yang sesuai kriteria pencarian.'
                            : 'Tidak ada lantai aktif. Centang "Show Inactive" untuk melihat semua data.'}
                        </td>
                      </tr>
                    ) : (
                      filteredFloors.map((fl: any) => {
                        const isSelected = selectedFloorId === fl.id;
                        const isInactive = fl.is_active === false;

                        return (
                          <tr
                            key={fl.id}
                            onClick={() => setSelectedFloorId(fl.id)}
                            style={{
                              cursor: 'pointer',
                              background: isSelected ? 'var(--brand-light)' : undefined,
                              borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent',
                              opacity: isInactive ? 0.55 : 1
                            }}
                          >
                            {/* Alias */}
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '3px 8px',
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 800,
                                fontFamily: 'monospace',
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)',
                                color: isSelected ? 'var(--brand)' : 'var(--text-main)',
                                letterSpacing: 0.5
                              }}>
                                {fl.alias || `FL-${fl.floor_number}`}
                              </span>
                            </td>

                            {/* Name */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--brand)' : 'var(--text-main)', fontSize: 13 }}>
                                  {fl.name || fl.floor_name}
                                </span>
                                {isInactive && (
                                  <span className="chip chip-danger" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                                    Inactive
                                  </span>
                                )}
                              </div>
                              {fl.building_name && (() => {
                                const parentTower = towersData.find((tw: any) => tw.name === fl.building_name || tw.alias === fl.building_name);
                                const isParentInactive = parentTower && parentTower.is_active === false;
                                return (
                                  <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span>{fl.building_name}</span>
                                    {isParentInactive && (
                                      <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontWeight: 700, border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                                        Tower Nonaktif
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>

                            {/* Description */}
                            <td>
                              <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                                {fl.description || '-'}
                              </div>
                            </td>

                            {/* Sort Key */}
                            <td style={{ textAlign: 'center', fontFamily: 'monospace', fontWeight: 800, fontSize: 13, color: isSelected ? 'var(--brand)' : 'var(--text-main)' }}>
                              {fl.sort_key ?? fl.sort_order ?? 0}
                            </td>

                            {/* Actions per-row */}
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditFloor(fl)}
                                  title="Edit"
                                  style={{
                                    width: 28, height: 28,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    border: '1px solid var(--border)',
                                    borderRadius: 5,
                                    background: 'var(--surface)',
                                    cursor: 'pointer',
                                    color: 'var(--brand)',
                                    transition: 'background 0.15s'
                                  }}
                                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--brand-light)')}
                                  onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface)')}
                                >
                                  <Edit2 size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFloor(fl)}
                                  title="Hapus"
                                  style={{
                                    width: 28, height: 28,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    border: '1px solid rgba(239,68,68,0.3)',
                                    borderRadius: 5,
                                    background: 'var(--surface)',
                                    cursor: 'pointer',
                                    color: '#ef4444',
                                    transition: 'background 0.15s'
                                  }}
                                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.08)')}
                                  onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface)')}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Status bar */}
              <div style={{
                position: 'sticky',
                bottom: 0,
                zIndex: 20,
                padding: '9px 16px',
                borderTop: '1px solid var(--border)',
                boxShadow: '0 -1px 0 var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--surface)',
                fontSize: 12,
                color: 'var(--text-faint)',
                flexShrink: 0
              }}>
                <span>
                  Menampilkan {filteredFloors.length} lantai{!floorShowInactive ? ' aktif' : ''} &middot; Klik baris untuk memilih
                </span>
                <span style={{ fontSize: 11, fontFamily: 'monospace' }}>
                  Floor Management &middot; Anvieo PMS
                </span>
              </div>
            </div>

            {/* ── MODAL FORM EDIT / DETAIL VIEW (FLOOR INFORMATION) ── */}
            {isFloorModalOpen && (
              <div
                onClick={() => setIsFloorModalOpen(false)}
                style={{
                  position: 'fixed',
                  inset: 0,
                  background: 'rgba(0,0,0,0.45)',
                  backdropFilter: 'blur(2px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'center',
                  paddingTop: 64,
                  overflowY: 'auto',
                  paddingBottom: 32
                }}
              >
                <div
                  className="erp-modal"
                  onClick={e => e.stopPropagation()}
                  style={{ maxWidth: 580, width: '92vw', position: 'relative', zIndex: 10000 }}
                >
                  <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Layers size={18} color="var(--brand)" />
                      <span className="erp-modal-title">
                        {floorEditId ? 'Edit Floor Information' : 'New Floor Information'}
                      </span>
                    </div>

                    {/* Checkbox Inactive di pojok kanan atas */}
                    {(() => {
                      const parentTower = towersData.find((tw: any) => tw.name === floorForm.building_name || tw.alias === floorForm.building_name);
                      const isParentInactive = parentTower && parentTower.is_active === false;

                      return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <label style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: isParentInactive ? 'not-allowed' : 'pointer',
                            userSelect: 'none',
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: (!floorForm.is_active || isParentInactive) ? 'rgba(239, 68, 68, 0.1)' : 'var(--surface-hover)',
                            border: (!floorForm.is_active || isParentInactive) ? '1px solid #ef4444' : '1px solid var(--border)',
                            color: (!floorForm.is_active || isParentInactive) ? '#ef4444' : 'var(--text-main)',
                            opacity: isParentInactive ? 0.75 : 1
                          }}
                          title={isParentInactive ? 'Tower gedung ini sedang nonaktif sehingga lantai terkunci nonaktif' : undefined}
                          >
                            <input
                              type="checkbox"
                              checked={!floorForm.is_active || isParentInactive}
                              disabled={isParentInactive}
                              onChange={e => {
                                if (!isParentInactive) {
                                  setFloorForm({ ...floorForm, is_active: !e.target.checked });
                                }
                              }}
                              style={{ width: 16, height: 16, accentColor: '#ef4444', cursor: isParentInactive ? 'not-allowed' : 'pointer' }}
                            />
                            <span>Inactive</span>
                            {isParentInactive && (
                              <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: '#ef4444', color: '#fff', fontWeight: 800 }}>
                                Terkunci (Tower Nonaktif)
                              </span>
                            )}
                          </label>

                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => setIsFloorModalOpen(false)}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  <form onSubmit={handleSaveFloor}>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {/* Row 1: Alias & Sort Key (2 Kolom) */}
                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Alias (Kode Singkat) *</label>
                          <input
                            className="erp-input"
                            placeholder="Contoh: GNDF, FSTF, SNDF"
                            value={floorForm.alias}
                            onChange={e => setFloorForm({ ...floorForm, alias: e.target.value.toUpperCase() })}
                            style={{ fontFamily: 'monospace', fontWeight: 700 }}
                            required
                          />
                          <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                            Kode singkatan lantai untuk identifikasi cepat PMS.
                          </span>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Sort Key (Urutan Tampilan)</label>
                          <StepperInput
                            value={floorForm.sort_key}
                            onChange={val => setFloorForm({ ...floorForm, sort_key: val })}
                            min={0}
                            max={999}
                          />
                          <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                            Nomor urut tampilan lantai (contoh: 0, 1, 2).
                          </span>
                        </div>
                      </div>

                      {/* Row 2: Name (Full Width) */}
                      <div className="erp-field">
                        <label className="erp-label">Name (Nama Lengkap Lantai / Seksi) *</label>
                        <input
                          className="erp-input"
                          placeholder="Contoh: Ground Floor, First Floor, Rooftop"
                          value={floorForm.name}
                          onChange={e => setFloorForm({ ...floorForm, name: e.target.value })}
                          required
                        />
                      </div>

                      {/* Row 3: Building / Wing */}
                      {(() => {
                        const parentTower = towersData.find((tw: any) => tw.name === floorForm.building_name || tw.alias === floorForm.building_name);
                        const isParentInactive = parentTower && parentTower.is_active === false;

                        return (
                          <div className="erp-field">
                            <label className="erp-label">Nama Gedung / Tower Properti</label>
                            <select
                              className="erp-select"
                              value={floorForm.building_name}
                              onChange={e => {
                                const bName = e.target.value;
                                const tw = towersData.find((t: any) => t.name === bName || t.alias === bName);
                                setFloorForm({
                                  ...floorForm,
                                  building_name: bName,
                                  is_active: tw && tw.is_active === false ? false : floorForm.is_active
                                });
                              }}
                            >
                              {towersData.map((tw: any) => (
                                <option key={tw.id} value={tw.name}>
                                  {tw.name} ({tw.alias}) {tw.is_active === false ? ' — [TOWER NONAKTIF]' : ''}
                                </option>
                              ))}
                            </select>

                            {isParentInactive && (
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: '8px 12px',
                                background: 'rgba(239, 68, 68, 0.08)',
                                borderRadius: 6,
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                color: '#ef4444',
                                fontSize: 11.5,
                                marginTop: 4
                              }}>
                                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                                <span>
                                  Tower <strong>{floorForm.building_name}</strong> berstatus <strong>NONAKTIF</strong>. Seluruh lantai pada tower ini terkunci nonaktif.
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Row 4: Description (Textarea) */}
                      <div className="erp-field">
                        <label className="erp-label">Description (Keterangan Fasilitas / Rincian Kamar)</label>
                        <textarea
                          className="erp-input"
                          rows={3}
                          style={{ height: 'auto', paddingTop: 8 }}
                          placeholder="Contoh: Lobby Utama, Front Desk, All-Day Dining & Kamar 101-118..."
                          value={floorForm.description}
                          onChange={e => setFloorForm({ ...floorForm, description: e.target.value })}
                        />
                        <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                          Rincian fasilitas, fungsi zona, atau rentang nomor kamar pada lantai ini.
                        </span>
                      </div>
                    </div>

                    <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={() => setIsFloorModalOpen(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="erp-btn erp-btn-primary"
                        disabled={isFloorSaving}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <Save size={14} />
                        <span>{isFloorSaving ? 'Menyimpan...' : (floorEditId ? 'Perbarui Data Lantai' : 'Simpan Lantai Baru')}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. ROOM OPERATION & CANVASING TIAP FLOOR */}
        {section === 'room-operation' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Room Operation — Peta Canvasing & Denah Kamar Tiap Floor
                </h2>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
                  Visualisasi tata letak kamar per lantai, pengaturan luas m², fasilitas, dan susunan koridor Front Desk
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className="erp-btn erp-btn-secondary"
                  onClick={() => notify(`Auto arrange posisi kamar pada ${selectedCanvasFloor} selesai!`)}
                >
                  <Shuffle size={14} />
                  <span>Auto Arrange Koridor</span>
                </button>
                <button 
                  className="erp-btn erp-btn-primary"
                  onClick={() => notify(`Posisi dan dimensi kamar ${selectedCanvasFloor} berhasil disimpan!`)}
                >
                  <Save size={14} />
                  <span>Simpan Posisi Canvasing</span>
                </button>
              </div>
            </div>

            {/* Floor Switcher Toolbar */}
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {['Lt. 1', 'Lt. 2', 'Lt. 3', 'Lt. 4', 'Lt. 5'].map((flr) => (
                  <button
                    key={flr}
                    onClick={() => setSelectedCanvasFloor(flr)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: selectedCanvasFloor === flr ? 700 : 500,
                      background: selectedCanvasFloor === flr ? 'var(--accent-primary, #2563eb)' : 'var(--bg-primary)',
                      color: selectedCanvasFloor === flr ? '#fff' : 'var(--text-primary)',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    🏢 {flr}
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas Area */}
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Floor Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Kamar di {selectedCanvasFloor}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                    {canvasRooms.filter(r => r.floor === selectedCanvasFloor).length} Unit
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Luas Kamar (m²)</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#8b5cf6' }}>
                    {canvasRooms.filter(r => r.floor === selectedCanvasFloor).reduce((acc, curr) => acc + (curr.size || 0), 0)} m²
                  </div>
                </div>
              </div>

              {/* Architectural Canvas */}
              <div style={{
                padding: 20,
                borderRadius: 12,
                background: 'var(--bg-secondary)',
                border: '2px dashed var(--border-color)',
                position: 'relative'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1' }}></span>
                      <b>🚪 Lift Tamu A & B</b> (Center Lobby)
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }}></span>
                      <b>🚨 Tangga Darurat</b> (Emergency Exit)
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#06b6d4' }}></span>
                      <b>🧹 Linen & Housekeeping Station</b>
                    </span>
                  </div>
                  <span style={{ fontSize: 11, fontStyle: 'italic' }}>Klik salah satu kamar untuk mengatur ukuran (m²) & fasilitas</span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                  gap: 14
                }}>
                  {canvasRooms
                    .filter(r => r.floor === selectedCanvasFloor)
                    .map((room) => {
                      const statusColors: Record<string, { bg: string; text: string; label: string }> = {
                        clean: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981', label: 'Clean / Ready' },
                        occupied: { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6', label: 'Occupied' },
                        dirty: { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444', label: 'Dirty (VD)' },
                        maintenance: { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b', label: 'Out of Order' }
                      };
                      const sc = statusColors[room.status] || statusColors.clean;

                      return (
                        <div
                          key={room.id}
                          onClick={() => setSelectedRoomForEdit(room)}
                          style={{
                            padding: 14,
                            borderRadius: 10,
                            background: 'var(--bg-primary)',
                            border: `1.5px solid ${room.status === 'occupied' ? '#3b82f6' : 'var(--border-color)'}`,
                            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{room.wing}</span>
                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 6,
                              background: sc.bg,
                              color: sc.text
                            }}>
                              {sc.label}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                            <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--text-primary)' }}>
                              {room.number}
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary, #2563eb)' }}>
                              {room.size} m²
                            </span>
                          </div>

                          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                            {room.type}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            🛏️ {room.bed}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {room.amenities.slice(0, 3).map((am: string, aIdx: number) => (
                              <span key={aIdx} style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                                {am}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 4. SEASONS CONFIGURATION VIEW (FLUSH ZERO-GAP PMS STANDARD) ────── */}
        {section === 'seasons' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
            
            {/* ── A. AREA SEARCH CRITERIA (FLUSH TOP, ZERO GAP) ── */}
            <div style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              flexShrink: 0
            }}>
              {/* Filter Controls Sebaris */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                {/* Source Type */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                    Source Type:
                  </label>
                  <select
                    className="erp-select"
                    value={seasonSourceTypeFilter}
                    onChange={e => setSeasonSourceTypeFilter(e.target.value)}
                    style={{ height: 32, minWidth: 140, fontSize: 12 }}
                  >
                    <option value="Select">Semua Saluran</option>
                    <option value="direct">Direct Guest</option>
                    <option value="ota">Online Travel Agent (OTA)</option>
                    <option value="corporate">Corporate / B2B</option>
                    <option value="agent">Travel Agent</option>
                    <option value="government">Government</option>
                  </select>
                </div>

                {/* Source */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                    Source:
                  </label>
                  <select
                    className="erp-select"
                    value={seasonSourceFilter}
                    onChange={e => setSeasonSourceFilter(e.target.value)}
                    style={{ height: 32, minWidth: 140, fontSize: 12 }}
                  >
                    <option value="--N/A--">-- Semua Sumber --</option>
                    {businessSourcesData.map((bs: any) => (
                      <option key={bs.id} value={bs.id}>
                        {bs.name} ({bs.code || bs.alias})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Season Type */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                    Season Type:
                  </label>
                  <select
                    className="erp-select"
                    value={seasonTypeFilter}
                    onChange={e => setSeasonTypeFilter(e.target.value)}
                    style={{ height: 32, minWidth: 150, fontSize: 12 }}
                  >
                    <option value="Select Season Type">Semua Tipe Musim</option>
                    {seasonTypesData.map((st: any) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Text Search & Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: 220 }}>
                  <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Cari Alias / Nama..."
                    value={seasonSearchQuery}
                    onChange={e => setSeasonSearchQuery(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') fetchSeasons(); }}
                    style={{ height: 32, paddingLeft: 28, fontSize: 12 }}
                  />
                </div>

                {/* Tampilkan Nonaktif Toggle */}
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  userSelect: 'none',
                  padding: '0 10px',
                  height: 32,
                  borderRadius: 6,
                  background: seasonShowInactive ? 'var(--brand-light, rgba(37, 99, 235, 0.08))' : 'var(--surface-hover)',
                  border: seasonShowInactive ? '1px solid var(--brand)' : '1px solid var(--border)'
                }}>
                  <input
                    type="checkbox"
                    checked={seasonShowInactive}
                    onChange={e => setSeasonShowInactive(e.target.checked)}
                    style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
                  />
                  <span>Tampilkan Nonaktif</span>
                </label>

                {/* Search Button */}
                <button
                  type="button"
                  className="erp-btn"
                  onClick={fetchSeasons}
                  title="Terapkan Filter Pencarian"
                  style={{ height: 32, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
                >
                  <Search size={13} color="var(--brand)" />
                  <span>Cari</span>
                </button>

                {/* Refresh Button */}
                <button
                  type="button"
                  className="erp-btn-icon"
                  onClick={() => {
                    setSeasonSourceTypeFilter('Select');
                    setSeasonSourceFilter('--N/A--');
                    setSeasonTypeFilter('Select Season Type');
                    setSeasonSearchQuery('');
                    setTimeout(() => fetchSeasons(), 50);
                  }}
                  title="Muat Ulang / Reset Filter"
                  style={{ width: 32, height: 32, borderRadius: 6, border: '1px solid var(--border)' }}
                >
                  <RefreshCw size={13} className={isSeasonLoading ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* ── B. DATA TABLE GRID (FLUSH ZERO GAP, STICKY THEAD & TFOOT) ── */}
            <div className="erp-table-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface)' }}>
              <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 20, borderBottom: '1px solid var(--border)' }}>
                    <th style={{ width: 90, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Alias</th>
                    <th style={{ minWidth: 160, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Nama Musim</th>
                    <th style={{ width: 130, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Dari (Hari-Bulan)</th>
                    <th style={{ width: 130, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Sampai</th>
                    <th style={{ width: 110, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Tanggal Mulai</th>
                    <th style={{ width: 110, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Kedaluwarsa</th>
                    <th style={{ width: 130, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Pengali / Surcharge</th>
                    <th style={{ width: 130, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Tipe Musim</th>
                    <th style={{ width: 100, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Status</th>
                    <th style={{ width: 100, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {isSeasonLoading && seasonsData.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>
                        <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block', color: 'var(--brand)' }} />
                        <span>Memuat master data seasons...</span>
                      </td>
                    </tr>
                  ) : filteredSeasons.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: 56, color: 'var(--text-sub)' }}>
                        <Calendar size={36} style={{ margin: '0 auto 12px', opacity: 0.35, display: 'block' }} />
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: 'var(--text-main)' }}>
                          Tidak Ada Data Periode Musim
                        </div>
                        <div style={{ fontSize: 12, marginBottom: 16 }}>
                          Belum ada konfigurasi season yang cocok dengan filter atau kriteria yang dipilih.
                        </div>
                        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            onClick={handleSeedSampleSeasons}
                            style={{ fontSize: 12, height: 34 }}
                          >
                            <Shuffle size={13} />
                            <span>Seed Data Season Indonesia (2024 - Sekarang)</span>
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={handleOpenNewSeason}
                            style={{ fontSize: 12, height: 34 }}
                          >
                            <Plus size={13} />
                            <span>Tambah Season Baru</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredSeasons.map((s: any) => {
                      const isSelected = s.id === selectedSeasonId;
                      return (
                        <tr
                          key={s.id}
                          onClick={() => setSelectedSeasonId(s.id)}
                          style={{
                            cursor: 'pointer',
                            background: isSelected 
                              ? 'var(--brand-muted, rgba(37, 99, 235, 0.12))' 
                              : 'transparent',
                            borderBottom: '1px solid var(--border)',
                            transition: 'background 0.12s'
                          }}
                          onMouseEnter={e => {
                            if (!isSelected) e.currentTarget.style.background = 'var(--surface-hover)';
                          }}
                          onMouseLeave={e => {
                            if (!isSelected) e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          {/* Alias */}
                          <td style={{ padding: '9px 14px', fontWeight: 700, fontFamily: 'monospace', color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-main)' }}>
                            <span style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: 'var(--surface-hover)',
                              border: '1px solid var(--border)'
                            }}>
                              {s.alias || '--'}
                            </span>
                          </td>

                          {/* Name */}
                          <td style={{ padding: '9px 14px', fontWeight: 600, color: 'var(--text-main)' }}>
                            <div>{s.name}</div>
                            {s.description && (
                              <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                                {s.description}
                              </div>
                            )}
                          </td>

                          {/* From */}
                          <td style={{ padding: '9px 14px', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            {s.from_day_month || computeDayMonth(s.start_date) || '--N/A--'}
                          </td>

                          {/* To */}
                          <td style={{ padding: '9px 14px', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            {s.to_day_month || (s.end_date ? computeDayMonth(s.end_date) : '--N/A--')}
                          </td>

                          {/* Start Date */}
                          <td style={{ padding: '9px 14px', fontFamily: 'monospace', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                            {formatDisplayDate(s.start_date)}
                          </td>

                          {/* Expiry Date */}
                          <td style={{ padding: '9px 14px', fontFamily: 'monospace', color: s.expiry_date ? 'var(--text-sub)' : 'var(--text-faint)', whiteSpace: 'nowrap' }}>
                            {formatDisplayDate(s.expiry_date)}
                          </td>

                          {/* Multiplier / Surcharge */}
                          <td style={{ padding: '9px 14px', whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                              {s.rate_multiplier ? `${s.rate_multiplier}x` : '1.0x'}
                            </div>
                            {s.flat_surcharge > 0 && (
                              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                +Rp {Number(s.flat_surcharge).toLocaleString('id-ID')}
                              </div>
                            )}
                          </td>

                          {/* Season Type */}
                          <td style={{ padding: '9px 14px' }}>
                            <span
                              className="chip"
                              style={{
                                background: `${s.season_type_color || '#3b82f6'}18`,
                                color: s.season_type_color || '#3b82f6',
                                borderColor: `${s.season_type_color || '#3b82f6'}40`,
                                fontWeight: 600,
                                fontSize: 11
                              }}
                            >
                              {s.season_type_name || 'Normal'}
                            </span>
                          </td>

                          {/* Status Aktif */}
                          <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                            {s.is_active !== false ? (
                              <span className="chip chip-success" style={{ fontSize: 11 }}>Aktif</span>
                            ) : (
                              <span className="chip chip-secondary" style={{ fontSize: 11 }}>Nonaktif</span>
                            )}
                          </td>

                          {/* Aksi */}
                          <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                onClick={e => {
                                  e.stopPropagation();
                                  handleOpenEditSeason(s);
                                }}
                                title="Edit Season"
                                style={{ width: 28, height: 28, borderRadius: 6, color: 'var(--brand, #2563eb)', border: '1px solid var(--border)' }}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                onClick={e => {
                                  e.stopPropagation();
                                  handleDeleteSeason(s.id, s.name);
                                }}
                                title="Hapus Season"
                                style={{ width: 28, height: 28, borderRadius: 6, color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.25)' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* ── C. STICKY FOOTER STATUS BAR (FLUSH BOTTOM) ── */}
            <div className="erp-status-footer" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 16px',
              fontSize: 12,
              color: 'var(--text-sub)',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              flexShrink: 0
            }}>
              <div>
                Total <strong>{filteredSeasons.length}</strong> Musim Terdaftar ({seasonsData.filter(s => s.is_active !== false).length} Aktif)
                {selectedSeasonId && (
                  <span>
                    &nbsp;&middot;&nbsp;Terpilih: <strong>{seasonsData.find(s => s.id === selectedSeasonId)?.name || selectedSeasonId}</strong>
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleOpenNewSeason}
                  style={{ height: 30, fontSize: 12, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Plus size={13} />
                  <span>Tambah Season Baru</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* 5. GENERIC MASTER CRUD TABLE VIEW FOR ALL OTHER CONFIG SECTIONS */}
        {!['property-info', 'towers', 'floors', 'room-operation', 'seasons'].includes(section) && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Master Data {meta.title}
                </h2>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {meta.desc}
                </p>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={() => setIsDrawerOpen(true)}>
                <Plus size={14} />
                <span>Tambah {meta.title}</span>
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34, fontSize: 12 }}
                  placeholder={`Cari data ${meta.title}...`}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select className="erp-select" style={{ width: 160 }} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">Semua Status</option>
                <option value="active">Aktif Saja</option>
                <option value="inactive">Non-Aktif</option>
              </select>
            </div>

            <div className="erp-table-container">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Kode</th>
                    <th>Nama / Judul</th>
                    <th>Keterangan / Parameter</th>
                    <th>Tipe Nilai</th>
                    <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{section.toUpperCase().slice(0, 4)}-01</td>
                    <td style={{ fontWeight: 600 }}>Standard {meta.title} 01</td>
                    <td>Konfigurasi parameter standar operasional hotel bintang 5</td>
                    <td><span className="chip chip-info">Sistem Otomatis</span></td>
                    <td style={{ textAlign: 'center' }}><span className="chip chip-success">Aktif</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <button className="erp-btn" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => notify('Edit parameter dibuka')}>
                        <Edit2 size={12} />
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{section.toUpperCase().slice(0, 4)}-02</td>
                    <td style={{ fontWeight: 600 }}>Premium Custom {meta.title} 02</td>
                    <td>Penyesuaian aturan khusus villa & tamu VIP</td>
                    <td><span className="chip chip-warning">Kustomisasi</span></td>
                    <td style={{ textAlign: 'center' }}><span className="chip chip-success">Aktif</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <button className="erp-btn" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => notify('Edit parameter dibuka')}>
                        <Edit2 size={12} />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ── DRAWER SLIDE-OVER UNTUK TAMBAH / EDIT DATA ───────────────── */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Tambah Data {meta.title}</h3>
              <button type="button" className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Drawer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={e => {
              e.preventDefault();
              notify(`Data ${meta.title} berhasil disimpan!`);
              setIsDrawerOpen(false);
            }}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Kode *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: KODE-01"
                    value={drawerData.code}
                    onChange={e => setDrawerData({ ...drawerData, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama / Judul *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder={`Nama ${meta.title}`}
                    value={drawerData.name}
                    onChange={e => setDrawerData({ ...drawerData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Keterangan / Aturan</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 80 }}
                    placeholder="Penjelasan fungsi parameter..."
                    value={drawerData.description}
                    onChange={e => setDrawerData({ ...drawerData, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsDrawerOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary">Simpan Data</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL EDIT SPESIFIKASI KAMAR ───────────────────────────── */}
      {selectedRoomForEdit && (
        <div className="erp-overlay" onClick={() => setSelectedRoomForEdit(null)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Spesifikasi & Dimensi Kamar {selectedRoomForEdit.number}
              </h3>
              <button onClick={() => setSelectedRoomForEdit(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              setCanvasRooms(prev => prev.map(r => r.id === selectedRoomForEdit.id ? selectedRoomForEdit : r));
              notify(`Dimensi kamar ${selectedRoomForEdit.number} berhasil diperbarui!`);
              setSelectedRoomForEdit(null);
            }}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={selectedRoomForEdit.number}
                      onChange={(e) => setSelectedRoomForEdit({ ...selectedRoomForEdit, number: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Luas Kamar (m²) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={selectedRoomForEdit.size}
                      onChange={(e) => setSelectedRoomForEdit({ ...selectedRoomForEdit, size: Number(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Kamar</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={selectedRoomForEdit.type}
                      onChange={(e) => setSelectedRoomForEdit({ ...selectedRoomForEdit, type: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Tempat Tidur</label>
                    <select
                      className="erp-select"
                      value={selectedRoomForEdit.bed}
                      onChange={(e) => setSelectedRoomForEdit({ ...selectedRoomForEdit, bed: e.target.value })}
                    >
                      <option value="King Bed">King Bed</option>
                      <option value="Twin Bed">Twin Bed</option>
                      <option value="Super King">Super King</option>
                      <option value="Grand King">Grand King</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Status Kebersihan</label>
                  <select
                    className="erp-select"
                    value={selectedRoomForEdit.status}
                    onChange={(e) => setSelectedRoomForEdit({ ...selectedRoomForEdit, status: e.target.value })}
                  >
                    <option value="clean">Clean / Siap Jual</option>
                    <option value="occupied">Occupied / Terisi</option>
                    <option value="dirty">Dirty / Perlu Housekeeping</option>
                    <option value="maintenance">Out of Order / Perbaikan</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setSelectedRoomForEdit(null)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary">Simpan Dimensi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SLIDER KANAN (DRAWER): TAMBAH / EDIT SEASON ───────────────── */}
      {isSeasonModalOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsSeasonModalOpen(false)} style={{ zIndex: 9999 }}>
          <div
            className="erp-drawer"
            style={{ width: 620, maxWidth: '95vw', zIndex: 10000, display: 'flex', flexDirection: 'column', height: '100%' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Drawer */}
            <div className="erp-drawer-header" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface)',
              flexShrink: 0
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  {seasonEditId ? 'Perbarui Data Season' : 'Tambah Season Baru'}
                </h3>
                <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                  Konfigurasi periode kalender musim dan penyesuaian tarif kamar
                </span>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsSeasonModalOpen(false)}
                title="Tutup Formulir"
                style={{
                  width: 32,
                  height: 32,
                  minWidth: 32,
                  minHeight: 32,
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--surface)',
                  color: 'var(--text-main)',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Form Drawer */}
            <form onSubmit={handleSaveSeason} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body erp-scroll" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, flex: 1, overflowY: 'auto' }}>
                
                {/* Section 1: Identitas & Klasifikasi */}
                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} style={{ color: 'var(--brand)' }} />
                    Identitas &amp; Klasifikasi Musim
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Alias / Kode *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="e.g. XMAS"
                        maxLength={10}
                        value={seasonForm.alias}
                        onChange={e => setSeasonForm({ ...seasonForm, alias: e.target.value.toUpperCase() })}
                        required
                        style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nama Lengkap Musim *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Contoh: Christmas Holiday Season"
                        value={seasonForm.name}
                        onChange={e => setSeasonForm({ ...seasonForm, name: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Musim (Klasifikasi) *</label>
                      <select
                        className="erp-select"
                        value={seasonForm.season_type_id}
                        onChange={e => setSeasonForm({ ...seasonForm, season_type_id: e.target.value })}
                        required
                      >
                        <option value="">-- Pilih Tipe Musim --</option>
                        {seasonTypesData.map((st: any) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Status Aktif</label>
                      <div style={{ display: 'flex', alignItems: 'center', height: 36, gap: 8 }}>
                        <input
                          type="checkbox"
                          id="season-active-toggle"
                          checked={seasonForm.is_active}
                          onChange={e => setSeasonForm({ ...seasonForm, is_active: e.target.checked })}
                          style={{ cursor: 'pointer', width: 16, height: 16, accentColor: 'var(--brand)' }}
                        />
                        <label htmlFor="season-active-toggle" style={{ fontSize: 12.5, fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>
                          Musim Aktif (Aktifkan untuk tarif)
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Saluran & Partner Sumber Bisnis */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={14} style={{ color: 'var(--brand)' }} />
                    Saluran Penjualan &amp; Partner Bisnis
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Source Type (Saluran)</label>
                      <select
                        className="erp-select"
                        value={seasonForm.source_type}
                        onChange={e => setSeasonForm({ ...seasonForm, source_type: e.target.value })}
                      >
                        <option value="">Semua Saluran (Berlaku Umum)</option>
                        <option value="direct">Direct Guest</option>
                        <option value="ota">Online Travel Agent (OTA)</option>
                        <option value="corporate">Corporate / B2B</option>
                        <option value="agent">Travel Agent</option>
                        <option value="government">Government</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Specific Business Source</label>
                      <select
                        className="erp-select"
                        value={seasonForm.business_source_id}
                        onChange={e => setSeasonForm({ ...seasonForm, business_source_id: e.target.value })}
                      >
                        <option value="">-- Semua Sumber Bisnis --</option>
                        {businessSourcesData.map((bs: any) => (
                          <option key={bs.id} value={bs.id}>
                            {bs.name} ({bs.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 3: Kalender & Masa Berlaku */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} style={{ color: 'var(--brand)' }} />
                    Kalender &amp; Tanggal Masa Berlaku
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Mulai (Start Date) *</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={seasonForm.start_date}
                        onChange={e => {
                          const val = e.target.value;
                          setSeasonForm({
                            ...seasonForm,
                            start_date: val,
                            from_day_month: computeDayMonth(val)
                          });
                        }}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Selesai (End Date)</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={seasonForm.end_date}
                        onChange={e => {
                          const val = e.target.value;
                          setSeasonForm({
                            ...seasonForm,
                            end_date: val,
                            to_day_month: val ? computeDayMonth(val) : ''
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Dari (Hari &amp; Bulan)
                      </label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <select
                          className="erp-select"
                          value={parseDayMonth(seasonForm.from_day_month).day}
                          onChange={e => handleDayMonthChange('from_day_month', 'day', e.target.value)}
                          style={{ height: 32, fontSize: 12, width: 70, flexShrink: 0 }}
                          title="Pilih Tanggal / Hari"
                        >
                          <option value="">Tgl</option>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                            <option key={d} value={String(d)}>{d}</option>
                          ))}
                        </select>
                        <select
                          className="erp-select"
                          value={parseDayMonth(seasonForm.from_day_month).month}
                          onChange={e => handleDayMonthChange('from_day_month', 'month', e.target.value)}
                          style={{ height: 32, fontSize: 12, flex: 1 }}
                          title="Pilih Bulan"
                        >
                          <option value="">-- Pilih Bulan --</option>
                          {MONTH_OPTIONS.map(m => (
                            <option key={m.value} value={m.value}>{m.label} ({m.value})</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Sampai (Hari &amp; Bulan)
                      </label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <select
                          className="erp-select"
                          value={parseDayMonth(seasonForm.to_day_month).day}
                          onChange={e => handleDayMonthChange('to_day_month', 'day', e.target.value)}
                          style={{ height: 32, fontSize: 12, width: 70, flexShrink: 0 }}
                          title="Pilih Tanggal / Hari"
                        >
                          <option value="">Tgl</option>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                            <option key={d} value={String(d)}>{d}</option>
                          ))}
                        </select>
                        <select
                          className="erp-select"
                          value={parseDayMonth(seasonForm.to_day_month).month}
                          onChange={e => handleDayMonthChange('to_day_month', 'month', e.target.value)}
                          style={{ height: 32, fontSize: 12, flex: 1 }}
                          title="Pilih Bulan"
                        >
                          <option value="">-- Pilih Bulan --</option>
                          {MONTH_OPTIONS.map(m => (
                            <option key={m.value} value={m.value}>{m.label} ({m.value})</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Kedaluwarsa (Expiry Date)</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={seasonForm.expiry_date}
                        onChange={e => setSeasonForm({ ...seasonForm, expiry_date: e.target.value })}
                      />
                      <span style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>Kosongkan jika berlaku tahunan tanpa batas (--N/A--)</span>
                    </div>
                  </div>
                </div>

                {/* Section 4: Kebijakan Tarif & Surcharge */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DollarSign size={14} style={{ color: 'var(--brand)' }} />
                    Kebijakan Multiplier Tarif &amp; Surcharge
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Rate Multiplier (Pengali)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.5"
                        max="5.0"
                        className="erp-input"
                        value={seasonForm.rate_multiplier}
                        onChange={e => setSeasonForm({ ...seasonForm, rate_multiplier: parseFloat(e.target.value) || 1.0 })}
                      />
                      <span style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>Contoh: 1.25x (Kenaikan 25% dari base rate)</span>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Flat Surcharge (Biaya Tetap Rp)</label>
                      <input
                        type="number"
                        step="5000"
                        min="0"
                        className="erp-input"
                        value={seasonForm.flat_surcharge}
                        onChange={e => setSeasonForm({ ...seasonForm, flat_surcharge: parseFloat(e.target.value) || 0 })}
                      />
                      <span style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>Biaya tambahan flat per malam</span>
                    </div>
                  </div>
                </div>

                {/* Section 5: Keterangan */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Keterangan / Catatan Kebijakan Musim</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      style={{ height: 'auto', paddingTop: 8 }}
                      placeholder="Rincian catatan, ketentuan minimum stay, atau peruntukan promosi..."
                      value={seasonForm.description}
                      onChange={e => setSeasonForm({ ...seasonForm, description: e.target.value })}
                    />
                  </div>
                </div>

              </div>

              {/* Footer Drawer */}
              <div className="erp-drawer-footer" style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsSeasonModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSeasonSaving}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                >
                  <Save size={14} />
                  <span>{isSeasonSaving ? 'Menyimpan...' : (seasonEditId ? 'Perbarui Data Season' : 'Simpan Season Baru')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
