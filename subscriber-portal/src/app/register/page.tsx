'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Building2, User, Mail, Phone, Lock, Eye, EyeOff,
  ChevronRight, ChevronLeft, Check, AlertCircle, Sparkles,
  ShoppingBag, Package, ShoppingCart, Calculator, Utensils,
  DollarSign, Layers, Users, CreditCard, LineChart,
  FolderKanban, FileText, Handshake, UserCheck, ShieldCheck,
  CheckCircle2, ArrowRight, Loader2, Info, Store, Briefcase,
  Factory, Hotel, Wheat, Building, Sun, Moon, Upload,
  Image as ImageIcon, Trash2, Globe, Clock
} from 'lucide-react';
import { api } from '@/lib/api';
import { setAuthCookie } from '@/lib/cookieHelper';
import { useToast } from '@/components/ToastProvider';
import { useTheme } from '@/components/ThemeProvider';
import styles from './register.module.css';

/* ── CANVAS ANIMATION BACKGROUND ── */
function CanvasWave({ theme }: { theme: 'light' | 'dark' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', resize);

    const spacing = 22;
    const rows = 60;
    const cols = 80;
    let time = 0;

    const isLight = theme === 'light';
    const dotColor = isLight ? 'rgba(37, 99, 235, 0.16)' : 'rgba(59, 130, 246, 0.22)';
    const lineColor = isLight ? 'rgba(37, 99, 235, 0.04)' : 'rgba(59, 130, 246, 0.04)';

    const render = () => {
      time += 0.015;
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.fillStyle = dotColor;

      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const x = (c - cols / 2) * spacing + width / 2;
          const distFromCenter = Math.sqrt(
            Math.pow((c - cols / 2) * spacing, 2) +
            Math.pow((r - rows / 2) * spacing, 2)
          );
          const wave = Math.sin(distFromCenter * 0.008 - time) * 35;
          const y = (r - rows / 2) * spacing + height / 2 + wave;

          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);

          if (r % 2 === 0 && c % 2 === 0) {
            ctx.fillRect(x - 1, y - 1, 2, 2);
          }
        }
        ctx.stroke();
      }
      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className={styles.canvas} />;
}

/* ── TIED MODULE BUNDLE DEFINITIONS ── */
// Rule: If any module in bundle is selected, ALL must be selected together.
const TIED_BUNDLES: string[][] = [
  ['hrm', 'payroll'],                 // HR & Payroll
  ['hcm', 'hrm', 'payroll'],          // HCM Talent & HR & Payroll
  ['restaurant', 'pos', 'inventory'], // Resto & POS & Inventory
  ['fixed_asset', 'finance'],         // Fixed Asset & Finance
  ['hotel', 'hotel_config'],          // Hotel PMS & Configuration
];

interface ModuleMeta {
  id: string;
  name: string;
  category: string;
  desc: string;
  icon: any;
  tiedWith?: string[];
}

const ALL_MODULES: ModuleMeta[] = [
  {
    id: 'hotel',
    name: 'Hotel Front Desk & PMS',
    category: 'Industri Spesifik',
    desc: 'Reservasi kamar, stay view matrix, fast check-in/out, multi-folio billing & audit malam.',
    icon: Hotel,
    tiedWith: ['hotel_config'],
  },
  {
    id: 'hotel_config',
    name: 'Konfigurasi Master Hotel',
    category: 'Industri Spesifik',
    desc: 'Master tipe kamar, gedung/tower, lantai, linear/non-linear tariff, dan parameter hotel.',
    icon: Layers,
    tiedWith: ['hotel'],
  },
  {
    id: 'inventory',
    name: 'Manajemen Stok & Gudang',
    category: 'Rantai Pasok',
    desc: 'Multi-gudang, kartu stok real-time, barcode scanning, batch & stok opname.',
    icon: Package,
    tiedWith: [],
  },
  {
    id: 'pos',
    name: 'Point of Sale (POS Kasir)',
    category: 'Penjualan & Niaga',
    desc: 'Aplikasi kasir ritel & resto, pembayaran QRIS, receipt printer & shift kasir.',
    icon: Calculator,
    tiedWith: ['restaurant', 'inventory'],
  },
  {
    id: 'restaurant',
    name: 'Restoran & F&B Management',
    category: 'Industri Spesifik',
    desc: 'Kitchen display screen (KDS), tata letak meja makan, split bill & pesanan menu.',
    icon: Utensils,
    tiedWith: ['pos', 'inventory'],
  },
  {
    id: 'hrm',
    name: 'HR Management (HRM)',
    category: 'HR & Operasional',
    desc: 'Master karyawan, presensi GPS mobile, struktur organisasi, izin & cuti.',
    icon: Users,
    tiedWith: ['payroll'],
  },
  {
    id: 'payroll',
    name: 'Payroll & Penggajian',
    category: 'HR & Operasional',
    desc: 'Kalkulasi gaji otomatis, potongan BPJS TK/Kes, PPh 21 TER, THR & slip digital.',
    icon: CreditCard,
    tiedWith: ['hrm'],
  },
  {
    id: 'hcm',
    name: 'HCM Talent Analytics',
    category: 'HR & Operasional',
    desc: 'Pemetaan kompetensi 9-box talent matrix, performance KPI & succession plan.',
    icon: LineChart,
    tiedWith: ['hrm', 'payroll'],
  },
  {
    id: 'finance',
    name: 'Finance & Akuntansi',
    category: 'Keuangan',
    desc: 'Buku besar otomatis (GL), neraca, laporan laba-rugi & rekonsiliasi bank.',
    icon: DollarSign,
    tiedWith: ['fixed_asset'],
  },
  {
    id: 'fixed_asset',
    name: 'Aset Tetap & Depresiasi',
    category: 'Keuangan',
    desc: 'Pencatatan aktiva tetap, penyusutan fiskal/komersial & integrasi jurnal GL.',
    icon: Layers,
    tiedWith: ['finance'],
  },
  {
    id: 'crm',
    name: 'CRM & Pipeline Penjualan',
    category: 'Penjualan & Niaga',
    desc: 'Pipeline prospek leads, histori interaksi prospek & manajemen deal penjualan.',
    icon: UserCheck,
    tiedWith: [],
  },
  {
    id: 'project',
    name: 'Manajemen Proyek & Task',
    category: 'Produktivitas',
    desc: 'Papan Kanban, Gantt chart milestone, alokasi tim & pelacakan budget proyek.',
    icon: FolderKanban,
    tiedWith: [],
  },
  {
    id: 'dms',
    name: 'Document Management (DMS)',
    category: 'Produktivitas',
    desc: 'Penyimpanan arsip digital aman, pelacakan revisi versi & tanda tangan digital.',
    icon: FileText,
    tiedWith: [],
  },
  {
    id: 'partner',
    name: 'Mitra & Vendor Management',
    category: 'Rantai Pasok',
    desc: 'Database supplier rekanan, perjanjian kontrak vendor & evaluasi performa.',
    icon: Handshake,
    tiedWith: [],
  },
  {
    id: 'order',
    name: 'Pesanan & Pengadaan (Order)',
    category: 'Rantai Pasok',
    desc: 'Pesanan penjualan (SO), purchase order (PO), delivery order & status pelacakan.',
    icon: ShoppingCart,
    tiedWith: ['inventory'],
  },
];

/* ── PRESETS BY BUSINESS SECTOR ── */
interface PresetInfo {
  label: string;
  icon: any;
  modules: string[];
  description: string;
}

const BUSINESS_PRESETS: Record<string, PresetInfo> = {
  hotel: {
    label: 'Perhotelan, Villa & Hospitality',
    icon: Hotel,
    description: 'Untuk hotel butik, resort, villa resort, guest house, dan penginapan pariwisata.',
    modules: ['hotel', 'hotel_config', 'fixed_asset', 'finance', 'pos', 'inventory', 'hrm', 'payroll', 'dms'],
  },
  retail: {
    label: 'Ritel, Toko Fisik & Online',
    icon: Store,
    description: 'Cocok untuk toko grosir/eceran, minimarket, butik, dan toko omnichannel.',
    modules: ['inventory', 'pos', 'finance', 'hrm', 'payroll'],
  },
  export_import: {
    label: 'Ekspor - Impor & Perdagangan Luar Negeri',
    icon: ShoppingBag,
    description: 'Ideal untuk eksportir komoditas, importir barang jadi, dan trading house.',
    modules: ['inventory', 'finance', 'partner', 'dms', 'hrm', 'payroll'],
  },
  fnb: {
    label: 'Restoran, Kafe, Bakery & F&B',
    icon: Utensils,
    description: 'Dirancang untuk resto, coffee shop, bakery, katering, dan waralaba kuliner.',
    modules: ['restaurant', 'pos', 'inventory', 'finance', 'hrm', 'payroll'],
  },
  manufacture: {
    label: 'Manufaktur & Pabrikasi',
    icon: Factory,
    description: 'Untuk pabrik pengolahan, konveksi garmen, bengkel perakitan & industri skala kecil.',
    modules: ['inventory', 'finance', 'fixed_asset', 'partner', 'hrm', 'payroll', 'project'],
  },
  services: {
    label: 'Jasa Profesional & Konsultan',
    icon: Briefcase,
    description: 'Untuk kantor konsultan hukum, akuntan, agensi digital, software house & arsitek.',
    modules: ['crm', 'project', 'finance', 'dms', 'hrm', 'payroll'],
  },
  agriculture: {
    label: 'Pertanian, Perkebunan & Perikanan',
    icon: Wheat,
    description: 'Untuk kelompok tani, perkebunan kelapa sawit/kopi, tambak ikan & distributor hasil bumi.',
    modules: ['inventory', 'order', 'finance', 'partner', 'hrm', 'payroll'],
  },
  corporate: {
    label: 'Korporasi & Holding Multi-Cabang',
    icon: Building,
    description: 'Untuk perusahaan menengah ke atas dengan banyak cabang dan struktur grup terpusat.',
    modules: ['hrm', 'payroll', 'hcm', 'finance', 'fixed_asset', 'inventory', 'order', 'project', 'dms', 'partner'],
  },
};

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();

  // Wizard Step: 1 = Identifikasi, 2 = Perusahaan, 3 = Modul, 4 = Konfirmasi, 5 = Sukses
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State - Step 1: User / Akun
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [jobTitle, setJobTitle] = useState('Owner / Founder');

  // Form State - Step 2: Perusahaan
  const [companyName, setCompanyName] = useState('');
  const [slug, setSlug] = useState('');
  const [businessScale, setBusinessScale] = useState('UMKM');
  const [businessType, setBusinessType] = useState('hotel');
  const [entityType, setEntityType] = useState('PT');
  const [employeeCount, setEmployeeCount] = useState('1-10');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [taxId, setTaxId] = useState('');
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [currency, setCurrency] = useState('IDR');

  // Logo upload state
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Subdomain slug validation state
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{ valid: boolean; available: boolean; message: string } | null>(null);

  // Form State - Step 3: Modul
  const [selectedModules, setSelectedModules] = useState<string[]>(BUSINESS_PRESETS.hotel.modules);
  const [categoryFilter, setCategoryFilter] = useState('Semua');

  // Loading & submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [registeredData, setRegisteredData] = useState<any>(null);
  const [redirectCountdown, setRedirectCountdown] = useState(5);

  // Auto-generate slug suggestion when company name changes (if user hasn't manually edited slug)
  const [userEditedSlug, setUserEditedSlug] = useState(false);
  useEffect(() => {
    if (!userEditedSlug && companyName.trim()) {
      const generated = companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 30);
      setSlug(generated);
    }
  }, [companyName, userEditedSlug]);

  // Debounced check-slug query
  useEffect(() => {
    if (!slug.trim() || slug.length < 3) {
      setSlugStatus(null);
      setSlugChecking(false);
      return;
    }

    setSlugChecking(true);
    const timer = setTimeout(async () => {
      try {
        const res: any = await api.get(`/auth/check-slug?slug=${encodeURIComponent(slug)}`);
        setSlugStatus(res);
      } catch (err: any) {
        setSlugStatus({
          valid: false,
          available: false,
          message: err.message || 'Gagal mengecek subdomain',
        });
      } finally {
        setSlugChecking(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [slug]);

  // Update recommended modules when businessType changes
  const handleBusinessTypeChange = (newType: string) => {
    setBusinessType(newType);
    if (BUSINESS_PRESETS[newType]) {
      setSelectedModules(BUSINESS_PRESETS[newType].modules);
    }
  };

  // Logo file upload handler
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran logo maksimal 2 MB', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Format file harus berupa gambar (PNG, JPG, SVG, WebP)', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const b64 = reader.result as string;
      setLogoBase64(b64);
      setLogoPreview(b64);
      showToast('Logo perusahaan berhasil dimuat.', 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoBase64(null);
    setLogoPreview(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  /* ── TIED MODULE RESOLVER (THE CORE RULE) ── */
  const handleToggleModule = (moduleId: string) => {
    const isCurrentlySelected = selectedModules.includes(moduleId);

    // Find all bundles that include this module
    const relevantBundles = TIED_BUNDLES.filter(bundle => bundle.includes(moduleId));

    if (relevantBundles.length === 0) {
      // Independent module: standard toggle
      if (isCurrentlySelected) {
        setSelectedModules(prev => prev.filter(id => id !== moduleId));
      } else {
        setSelectedModules(prev => [...prev, moduleId]);
      }
      return;
    }

    if (!isCurrentlySelected) {
      // TURNING ON: Must turn ON ALL interrelated modules in all bundles containing this module!
      const toAdd = new Set<string>([moduleId]);
      for (const bundle of relevantBundles) {
        bundle.forEach(m => toAdd.add(m));
      }
      const newSelection = Array.from(new Set([...selectedModules, ...Array.from(toAdd)]));
      setSelectedModules(newSelection);

      // Inform user with subtle feedback
      const addedOther = Array.from(toAdd).filter(m => m !== moduleId);
      if (addedOther.length > 0) {
        const names = addedOther
          .map(id => ALL_MODULES.find(m => m.id === id)?.name || id)
          .join(', ');
        showToast(`Paket Terkait: Modul [${names}] otomatis diaktifkan bersamaan.`, 'info');
      }
    } else {
      // TURNING OFF:
      // If user turns OFF one module in a bundle, all interrelated modules in that bundle are turned OFF together!
      const toRemove = new Set<string>([moduleId]);
      for (const bundle of relevantBundles) {
        bundle.forEach(m => toRemove.add(m));
      }
      const newSelection = selectedModules.filter(id => !toRemove.has(id));
      setSelectedModules(newSelection);

      const removedOther = Array.from(toRemove).filter(m => m !== moduleId && selectedModules.includes(m));
      if (removedOther.length > 0) {
        const names = removedOther
          .map(id => ALL_MODULES.find(m => m.id === id)?.name || id)
          .join(', ');
        showToast(`Paket Terkait: Modul [${names}] ikut dinonaktifkan karena saling ketergantungan.`, 'info');
      }
    }
  };

  // Helper: check if a module is tied to any other module
  const getTiedModuleNames = (moduleId: string): string[] => {
    const tiedSet = new Set<string>();
    for (const bundle of TIED_BUNDLES) {
      if (bundle.includes(moduleId)) {
        bundle.forEach(m => {
          if (m !== moduleId) tiedSet.add(m);
        });
      }
    }
    return Array.from(tiedSet).map(id => ALL_MODULES.find(m => m.id === id)?.name || id);
  };

  // Filtered modules by category
  const categories = ['Semua', 'Industri Spesifik', 'Keuangan', 'HR & Operasional', 'Rantai Pasok', 'Penjualan & Niaga', 'Produktivitas'];
  const filteredModules = useMemo(() => {
    if (categoryFilter === 'Semua') return ALL_MODULES;
    return ALL_MODULES.filter(m => m.category === categoryFilter);
  }, [categoryFilter]);

  // Step 1 Validation
  const validateStep1 = (): boolean => {
    setErrorMessage('');
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Nama lengkap wajib diisi minimal 2 karakter.');
      return false;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Format alamat email bisnis tidak valid.');
      return false;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setErrorMessage('Nomor HP/WhatsApp tidak valid (minimal 8 digit).');
      return false;
    }
    if (!password || password.length < 6) {
      setErrorMessage('Password minimal 6 karakter.');
      return false;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak cocok dengan password.');
      return false;
    }
    return true;
  };

  // Step 2 Validation
  const validateStep2 = (): boolean => {
    setErrorMessage('');
    if (!companyName.trim() || companyName.trim().length < 2) {
      setErrorMessage('Nama perusahaan/usaha wajib diisi.');
      return false;
    }
    if (!slug.trim() || slug.length < 3) {
      setErrorMessage('Subdomain workspace minimal 3 karakter.');
      return false;
    }
    if (slugStatus && !slugStatus.available) {
      setErrorMessage(slugStatus.message || 'Subdomain tidak tersedia atau format tidak valid.');
      return false;
    }
    return true;
  };

  // Step 3 Validation
  const validateStep3 = (): boolean => {
    setErrorMessage('');
    if (selectedModules.length === 0) {
      setErrorMessage('Silakan pilih minimal 1 paket modul untuk memulai workspace Anda.');
      return false;
    }
    return true;
  };

  // Navigation handlers
  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    if (currentStep === 3 && !validateStep3()) return;
    setCurrentStep(prev => prev + 1);
    setErrorMessage('');
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
    setErrorMessage('');
  };

  // Final Registration Submission
  const handleRegisterSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password: password,
        job_title: jobTitle,
        company_name: companyName.trim(),
        slug: slug.trim().toLowerCase(),
        business_scale: businessScale,
        business_type: businessType,
        entity_type: entityType,
        employee_count: employeeCount,
        city: city.trim(),
        address: address.trim(),
        tax_id: taxId.trim(),
        timezone: timezone,
        currency: currency,
        logo_base64: logoBase64,
        selected_modules: selectedModules,
      };

      const res: any = await api.post('/auth/register', payload);

      if (res && res.status === 'success') {
        // Store auth token in cookie for auto-login
        if (res.access_token) {
          setAuthCookie(res.access_token, 30);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('auth-changed'));
          }
        }

        setRegisteredData(res);
        setCurrentStep(5); // Move to success step
        showToast('Workspace berhasil dibuat! Selamat datang di ANVIEO ERP.', 'success');
      } else {
        throw new Error(res?.message || 'Pendaftaran gagal');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan saat memproses pendaftaran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auto-redirect countdown in step 5
  useEffect(() => {
    if (currentStep !== 5) return;
    const timer = setInterval(() => {
      setRedirectCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push('/dashboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentStep, router]);

  return (
    <>
      <CanvasWave theme={theme} />
      <div className={styles.registerPage}>
        {/* TOP BAR */}
        <div className={styles.topBar}>
          <Link href="/login" className={styles.brandLogo}>
            <img src="/anvieo.png" alt="ANVIEO ERP" className={styles.logoImg} />
            <div>
              <h1 className={styles.brandName}>
                ANVIEO <span className={styles.brandHighlight}>ERP</span>
              </h1>
            </div>
            <span className={styles.brandSlogan}>ERP &amp; AI dalam Satu Platform, Kendali Penuh Bisnis Anda</span>
          </Link>
          <div className={styles.topBarActions}>
            <button
              type="button"
              className={styles.themeToggleBtn}
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
            <Link href="/login" className={styles.backToLogin}>
              Sudah punya akun? Masuk
            </Link>
          </div>
        </div>

        {/* STEPPER PROGRESS BAR */}
        {currentStep <= 4 && (
          <div className={styles.stepperContainer}>
            <div className={styles.stepperSteps}>
              {/* Step 1 */}
              <button
                type="button"
                className={styles.stepItem}
                onClick={() => currentStep > 1 && setCurrentStep(1)}
              >
                <div className={`${styles.stepCircle} ${currentStep === 1 ? styles.stepCircleActive : currentStep > 1 ? styles.stepCircleCompleted : ''}`}>
                  {currentStep > 1 ? <Check size={16} /> : '1'}
                </div>
                <div className={styles.stepMeta}>
                  <span className={styles.stepIndexLabel}>Langkah 1</span>
                  <span className={`${styles.stepTitle} ${currentStep === 1 ? styles.stepTitleActive : ''}`}>
                    Identifikasi Akun
                  </span>
                </div>
              </button>

              <div className={`${styles.stepConnector} ${currentStep > 1 ? styles.stepConnectorActive : ''}`} />

              {/* Step 2 */}
              <button
                type="button"
                className={styles.stepItem}
                onClick={() => currentStep > 2 && setCurrentStep(2)}
                disabled={currentStep < 2}
              >
                <div className={`${styles.stepCircle} ${currentStep === 2 ? styles.stepCircleActive : currentStep > 2 ? styles.stepCircleCompleted : ''}`}>
                  {currentStep > 2 ? <Check size={16} /> : '2'}
                </div>
                <div className={styles.stepMeta}>
                  <span className={styles.stepIndexLabel}>Langkah 2</span>
                  <span className={`${styles.stepTitle} ${currentStep === 2 ? styles.stepTitleActive : ''}`}>
                    Profil Perusahaan
                  </span>
                </div>
              </button>

              <div className={`${styles.stepConnector} ${currentStep > 2 ? styles.stepConnectorActive : ''}`} />

              {/* Step 3 */}
              <button
                type="button"
                className={styles.stepItem}
                onClick={() => currentStep > 3 && setCurrentStep(3)}
                disabled={currentStep < 3}
              >
                <div className={`${styles.stepCircle} ${currentStep === 3 ? styles.stepCircleActive : currentStep > 3 ? styles.stepCircleCompleted : ''}`}>
                  {currentStep > 3 ? <Check size={16} /> : '3'}
                </div>
                <div className={styles.stepMeta}>
                  <span className={styles.stepIndexLabel}>Langkah 3</span>
                  <span className={`${styles.stepTitle} ${currentStep === 3 ? styles.stepTitleActive : ''}`}>
                    Rekomendasi Modul
                  </span>
                </div>
              </button>

              <div className={`${styles.stepConnector} ${currentStep > 3 ? styles.stepConnectorActive : ''}`} />

              {/* Step 4 */}
              <button
                type="button"
                className={styles.stepItem}
                disabled={currentStep < 4}
              >
                <div className={`${styles.stepCircle} ${currentStep === 4 ? styles.stepCircleActive : ''}`}>
                  4
                </div>
                <div className={styles.stepMeta}>
                  <span className={styles.stepIndexLabel}>Langkah 4</span>
                  <span className={`${styles.stepTitle} ${currentStep === 4 ? styles.stepTitleActive : ''}`}>
                    Konfirmasi & Masuk
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* MAIN CARD CONTAINER */}
        <div className={styles.mainCard}>
          {errorMessage && (
            <div className={styles.errorBanner}>
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* STEP 1: IDENTIFIKASI AKUN PENDAFTAR                          */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div>
              <div className={styles.stepHeader}>
                <div className={styles.stepBadge}>
                  <User size={13} />
                  <span>Identifikasi Pengguna</span>
                </div>
                <h2 className={styles.stepHeading}>Buat Akun Administrator</h2>
                <p className={styles.stepSubheading}>
                  Lengkapi identitas Anda sebagai pengelola atau pemilik workspace perusahaan.
                </p>
              </div>

              <div className={styles.formGrid}>
                {/* Full Name */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Nama Lengkap Pemilik / Pendaftar <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <User size={16} className={styles.inputIcon} />
                    <input
                      type="text"
                      className={styles.inputField}
                      placeholder="Contoh: Budi Prasetyo, S.E."
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Role / Jabatan */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Jabatan di Perusahaan <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Briefcase size={16} className={styles.inputIcon} />
                    <input
                      type="text"
                      className={styles.inputField}
                      placeholder="Owner, Direktur, General Manager, dll"
                      value={jobTitle}
                      onChange={e => setJobTitle(e.target.value)}
                    />
                  </div>
                </div>

                {/* Email */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Email Bisnis / Pribadi <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Mail size={16} className={styles.inputIcon} />
                    <input
                      type="email"
                      className={styles.inputField}
                      placeholder="nama@perusahaan.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Phone / WhatsApp */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Nomor WhatsApp / Handphone <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Phone size={16} className={styles.inputIcon} />
                    <input
                      type="tel"
                      className={styles.inputField}
                      placeholder="081234567890"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Kata Sandi (Password) <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Lock size={16} className={styles.inputIcon} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={styles.inputField}
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Konfirmasi Kata Sandi <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Lock size={16} className={styles.inputIcon} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={styles.inputField}
                      placeholder="Ulangi kata sandi Anda"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className={styles.bottomActions}>
                <Link href="/login" className={styles.btnSecondary}>
                  <ChevronLeft size={16} />
                  <span>Kembali ke Login</span>
                </Link>
                <button type="button" className={styles.btnPrimary} onClick={handleNext}>
                  <span>Lanjut: Profil Perusahaan</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* STEP 2: DETAIL PERUSAHAAN (UMKM, STARTUP, KORPORAT)          */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div>
              <div className={styles.stepHeader}>
                <div className={styles.stepBadge}>
                  <Building2 size={13} />
                  <span>Profil Bisnis & Perusahaan</span>
                </div>
                <h2 className={styles.stepHeading}>Informasi Usaha / Badan Usaha</h2>
                <p className={styles.stepSubheading}>
                  Sesuaikan profil bisnis Anda untuk menerima rekomendasi modul dan arsitektur sistem yang presisi.
                </p>
              </div>

              {/* Business Scale Selection Cards */}
              <div className={styles.inputGroup} style={{ marginBottom: 20 }}>
                <label className={styles.label}>
                  <span>Skala Bisnis <span className={styles.requiredMark}>*</span></span>
                </label>
                <div className={styles.scaleSelectorGrid}>
                  {[
                    { id: 'UMKM', title: 'UMKM', desc: 'Usaha Mikro & Kecil bertumbuh' },
                    { id: 'Startup', title: 'Startup', desc: 'Rintisan teknologi & inovasi' },
                    { id: 'Menengah', title: 'Menengah', desc: 'Bisnis berkembang multi-cabang' },
                    { id: 'Korporat', title: 'Korporat', desc: 'Holding, Enterprise & BUMN' },
                  ].map(scale => (
                    <button
                      type="button"
                      key={scale.id}
                      className={`${styles.scaleCard} ${businessScale === scale.id ? styles.scaleCardActive : ''}`}
                      onClick={() => setBusinessScale(scale.id)}
                    >
                      <Building size={18} className={styles.scaleIcon} />
                      <span className={styles.scaleName}>{scale.title}</span>
                      <span className={styles.scaleDesc}>{scale.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.formGrid}>
                {/* Company Name */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Nama Usaha / Perusahaan / Brand <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Building2 size={16} className={styles.inputIcon} />
                    <input
                      type="text"
                      className={styles.inputField}
                      placeholder="Contoh: Royal Heritage Hotel / PT Indojaya Niaga"
                      value={companyName}
                      onChange={e => setCompanyName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Subdomain Workspace */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Alamat Subdomain Workspace <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.subdomainWrapper}>
                    <input
                      type="text"
                      className={styles.subdomainInput}
                      placeholder="namabisnis"
                      value={slug}
                      onChange={e => {
                        setUserEditedSlug(true);
                        setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                      }}
                      required
                    />
                    <div className={styles.subdomainSuffix}>.anvieo.com</div>
                  </div>
                  {slug.length >= 3 && (
                    <div className={styles.slugStatusMessage}>
                      {slugChecking ? (
                        <span className={styles.slugChecking}>
                          <Loader2 size={12} className={styles.spin} style={{ display: 'inline', marginRight: 4 }} />
                          Memeriksa ketersediaan...
                        </span>
                      ) : slugStatus?.available ? (
                        <span className={styles.slugAvailable}>
                          <Check size={14} style={{ display: 'inline', marginRight: 4 }} />
                          {slugStatus.message}
                        </span>
                      ) : slugStatus ? (
                        <span className={styles.slugUnavailable}>
                          <AlertCircle size={14} style={{ display: 'inline', marginRight: 4 }} />
                          {slugStatus.message}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>

                {/* Sektor Industri / Jenis Bisnis */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Sektor Industri / Jenis Bisnis <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <select
                    className={styles.selectField}
                    value={businessType}
                    onChange={e => handleBusinessTypeChange(e.target.value)}
                  >
                    <option value="hotel">🏨 Perhotelan & Hospitality (Front Desk, Stay View)</option>
                    <option value="retail">🛍️ Ritel & Toko Fisik/Online</option>
                    <option value="export_import">🚢 Ekspor - Impor & Grosir Internasional</option>
                    <option value="fnb">🍽️ Restoran, Kafe & F&B</option>
                    <option value="manufacture">🏭 Manufaktur & Pabrikasi</option>
                    <option value="services">💼 Jasa Profesional & Agensi</option>
                    <option value="agriculture">🌾 Pertanian & Agribisnis</option>
                    <option value="corporate">🏛️ Korporasi & Holding Multi-Divisi</option>
                  </select>
                </div>

                {/* Bentuk Badan Usaha */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Bentuk Badan Usaha <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <select
                    className={styles.selectField}
                    value={entityType}
                    onChange={e => setEntityType(e.target.value)}
                  >
                    <option value="PT">PT (Perseroan Terbatas)</option>
                    <option value="PT Perorangan">PT Perorangan (UMKM)</option>
                    <option value="CV">CV (Commanditaire Vennootschap)</option>
                    <option value="UD">UD / Usaha Dagang</option>
                    <option value="Perorangan">Perorangan / Belum Berbadan Hukum</option>
                    <option value="Koperasi">Koperasi</option>
                    <option value="Yayasan">Yayasan / Lembaga Nirlaba</option>
                  </select>
                </div>

                {/* Zona Waktu Operasional */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Zona Waktu Operasional <span className={styles.requiredMark}>*</span></span>
                  </label>
                  <div className={styles.inputWrapper}>
                    <Clock size={16} className={styles.inputIcon} />
                    <select
                      className={styles.selectField}
                      value={timezone}
                      onChange={e => setTimezone(e.target.value)}
                    >
                      <option value="Asia/Jakarta">WIB — Jakarta, Bandung, Medan, Surabaya (UTC+7)</option>
                      <option value="Asia/Makassar">WITA — Bali, Makassar, Balikpapan, Manado (UTC+8)</option>
                      <option value="Asia/Jayapura">WIT — Jayapura, Ambon, Sorong (UTC+9)</option>
                    </select>
                  </div>
                </div>

                {/* Jumlah Karyawan */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Jumlah Karyawan / Tim</span>
                  </label>
                  <select
                    className={styles.selectField}
                    value={employeeCount}
                    onChange={e => setEmployeeCount(e.target.value)}
                  >
                    <option value="1-10">1 - 10 Orang (Mikro)</option>
                    <option value="11-50">11 - 50 Orang (Kecil)</option>
                    <option value="51-250">51 - 250 Orang (Menengah)</option>
                    <option value=">250">&gt; 250 Orang (Besar / Korporasi)</option>
                  </select>
                </div>

                {/* Kota / Domisili */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>Kota / Domisili Usaha</span>
                  </label>
                  <input
                    type="text"
                    className={`${styles.inputField} ${styles.inputFieldNoIcon}`}
                    placeholder="Contoh: Jakarta Selatan, Surabaya, Denpasar"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                  />
                </div>

                {/* NPWP */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>
                    <span>NPWP Usaha / Perusahaan <span className={styles.optionalMark}>(Opsional)</span></span>
                  </label>
                  <input
                    type="text"
                    className={`${styles.inputField} ${styles.inputFieldNoIcon}`}
                    placeholder="Contoh: 01.234.567.8-901.000"
                    value={taxId}
                    onChange={e => setTaxId(e.target.value)}
                  />
                </div>

                {/* Alamat Lengkap */}
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label className={styles.label}>
                    <span>Alamat Kantor / Hotel / Toko <span className={styles.optionalMark}>(Opsional)</span></span>
                  </label>
                  <textarea
                    className={styles.textareaField}
                    placeholder="Jl. Jenderal Sudirman No. 45, Gedung Menara Mandiri..."
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    rows={2}
                  />
                </div>

                {/* Logo Perusahaan (Opsional) */}
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label className={styles.label}>
                    <span>Logo Perusahaan / Properti Hotel <span className={styles.optionalMark}>(Opsional, maks 2MB)</span></span>
                  </label>
                  <div className={styles.logoUploadContainer}>
                    <div className={styles.logoPreviewBox}>
                      {logoPreview ? (
                        <img src={logoPreview} alt="Logo Preview" className={styles.logoPreviewImg} />
                      ) : (
                        <ImageIcon size={22} style={{ color: 'var(--reg-text-faint)' }} />
                      )}
                    </div>
                    <div className={styles.logoUploadMeta}>
                      <span className={styles.logoUploadTitle}>
                        {logoPreview ? 'Logo perusahaan terpasang' : 'Pilih logo perusahaan atau brand'}
                      </span>
                      <span className={styles.logoUploadSub}>
                        Format PNG, JPG, atau WebP disarankan untuk kop surat, invoice, dan header sistem.
                      </span>
                      <div className={styles.logoUploadBtns}>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleLogoChange}
                        />
                        <button
                          type="button"
                          className={styles.uploadFileBtn}
                          onClick={() => logoInputRef.current?.click()}
                        >
                          <Upload size={13} />
                          <span>{logoPreview ? 'Ganti Logo' : 'Unggah Logo'}</span>
                        </button>
                        {logoPreview && (
                          <button
                            type="button"
                            className={styles.removeLogoBtn}
                            onClick={handleRemoveLogo}
                          >
                            <Trash2 size={13} />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.bottomActions}>
                <button type="button" className={styles.btnSecondary} onClick={handleBack}>
                  <ChevronLeft size={16} />
                  <span>Kembali</span>
                </button>
                <button type="button" className={styles.btnPrimary} onClick={handleNext}>
                  <span>Lanjut: Rekomendasi Modul</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* STEP 3: REKOMENDASI & KUSTOMISASI MODUL DENGAN TIED BUNDLE  */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div>
              <div className={styles.stepHeader}>
                <div className={styles.stepBadge}>
                  <Sparkles size={13} />
                  <span>Paket Modul Pintar</span>
                </div>
                <h2 className={styles.stepHeading}>Pilihan Modul Operasional</h2>
                <p className={styles.stepSubheading}>
                  Sistem telah menyusun modul rekomendasi berdasarkan sektor bisnis <strong>{BUSINESS_PRESETS[businessType]?.label}</strong>. Anda dapat mengkustomisasi sesuai kebutuhan.
                </p>
              </div>

              {/* Highlight Recommendation Notice */}
              <div className={styles.recommendationNotice}>
                <div className={styles.noticeIconCol}>
                  <Sparkles size={20} />
                </div>
                <div className={styles.noticeTextCol}>
                  <h4 className={styles.noticeTitle}>
                    Rekomendasi Cerdas untuk {BUSINESS_PRESETS[businessType]?.label}
                  </h4>
                  <p className={styles.noticeBody}>
                    {BUSINESS_PRESETS[businessType]?.description}
                  </p>
                  <div className={styles.tiedConstraintAlert}>
                    <Info size={16} style={{ flexShrink: 0 }} />
                    <span>
                      <strong>Aturan Keterkaitan Modul:</strong> Modul yang bertanda 🔗 saling bergantung secara arsitektural (misal: Hotel PMS &amp; Konfigurasi Hotel, Resto &amp; Kasir, atau HR &amp; Penggajian). Modul-modul yang terikat wajib dipilih bersamaan dan tidak dapat dipisahkan.
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter Tabs & Quick Action Buttons */}
              <div className={styles.filterRow}>
                <div className={styles.categoryTabs}>
                  {categories.map(cat => (
                    <button
                      type="button"
                      key={cat}
                      className={`${styles.categoryTab} ${categoryFilter === cat ? styles.categoryTabActive : ''}`}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className={styles.filterActions}>
                  <button
                    type="button"
                    className={styles.actionPillBtn}
                    onClick={() => {
                      if (BUSINESS_PRESETS[businessType]) {
                        setSelectedModules(BUSINESS_PRESETS[businessType].modules);
                        showToast('Modul dikembalikan ke preset rekomendasi sektor bisnis.', 'info');
                      }
                    }}
                  >
                    Reset Rekomendasi
                  </button>
                  <button
                    type="button"
                    className={styles.actionPillBtn}
                    onClick={() => {
                      setSelectedModules(ALL_MODULES.map(m => m.id));
                      showToast('Semua modul telah diaktifkan.', 'info');
                    }}
                  >
                    Pilih Semua ({ALL_MODULES.length})
                  </button>
                </div>
              </div>

              {/* MODULE CARDS GRID */}
              <div className={styles.modulesGrid}>
                {filteredModules.map(mod => {
                  const isSelected = selectedModules.includes(mod.id);
                  const isRecommended = BUSINESS_PRESETS[businessType]?.modules.includes(mod.id);
                  const Icon = mod.icon;
                  const tiedNames = getTiedModuleNames(mod.id);

                  return (
                    <div
                      key={mod.id}
                      className={`${styles.moduleCard} ${isSelected ? styles.moduleCardSelected : ''}`}
                      onClick={() => handleToggleModule(mod.id)}
                    >
                      <div>
                        <div className={styles.moduleTopRow}>
                          <div className={styles.moduleIconBox}>
                            <Icon size={20} />
                          </div>
                          <div className={styles.moduleMeta}>
                            <div className={styles.moduleCategoryTag}>{mod.category}</div>
                            <h3 className={styles.moduleName}>{mod.name}</h3>
                          </div>
                          <div className={`${styles.checkboxIndicator} ${isSelected ? styles.checkboxIndicatorChecked : ''}`}>
                            {isSelected && <Check size={14} />}
                          </div>
                        </div>

                        <p className={styles.moduleDesc}>{mod.desc}</p>
                      </div>

                      <div className={styles.moduleFooter}>
                        {tiedNames.length > 0 ? (
                          <span className={styles.tiedBadge} title={`Terikat dengan: ${tiedNames.join(', ')}`}>
                            🔗 Terikat: {tiedNames.slice(0, 2).join(', ')}{tiedNames.length > 2 ? '...' : ''}
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--reg-text-faint)' }}>Mandiri</span>
                        )}

                        {isRecommended && (
                          <span className={styles.recommendedBadge}>
                            ⭐ Rekomendasi
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.bottomActions}>
                <button type="button" className={styles.btnSecondary} onClick={handleBack}>
                  <ChevronLeft size={16} />
                  <span>Kembali</span>
                </button>
                <button type="button" className={styles.btnPrimary} onClick={handleNext}>
                  <span>Lanjut: Konfirmasi ({selectedModules.length} Modul Terpilih)</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* STEP 4: REVIEW & KONFIRMASI PENDAFTARAN                      */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <div>
              <div className={styles.stepHeader}>
                <div className={styles.stepBadge}>
                  <ShieldCheck size={13} />
                  <span>Verifikasi Akhir</span>
                </div>
                <h2 className={styles.stepHeading}>Konfirmasi Data Registrasi</h2>
                <p className={styles.stepSubheading}>
                  Tinjau kembali data pendaftaran Anda sebelum workspace diaktivasi secara otomatis.
                </p>
              </div>

              {/* Summary 1: Identitas Akun */}
              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSectionTitle}>
                  <User size={16} style={{ color: 'var(--reg-brand)' }} />
                  <span>Akun Administrator</span>
                </h3>
                <div className={styles.reviewGrid}>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Nama Administrator</span>
                    <span className={styles.reviewValue}>{fullName}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Jabatan</span>
                    <span className={styles.reviewValue}>{jobTitle || 'Owner / Founder'}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Email Bisnis</span>
                    <span className={styles.reviewValue}>{email}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>No. WhatsApp</span>
                    <span className={styles.reviewValue}>{phone}</span>
                  </div>
                </div>
              </div>

              {/* Summary 2: Perusahaan & Workspace */}
              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSectionTitle}>
                  <Building2 size={16} style={{ color: 'var(--reg-brand)' }} />
                  <span>Profil Perusahaan &amp; Domain</span>
                </h3>
                <div className={styles.reviewGrid}>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Nama Usaha &amp; Badan Usaha</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {logoPreview && (
                        <img src={logoPreview} alt="Logo" style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 4 }} />
                      )}
                      <span className={styles.reviewValue}>{entityType} {companyName}</span>
                    </div>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Subdomain Workspace</span>
                    <span className={styles.reviewValue} style={{ color: 'var(--reg-brand)', fontFamily: 'monospace' }}>
                      https://{slug}.anvieo.com
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Skala &amp; Sektor Bisnis</span>
                    <span className={styles.reviewValue}>{businessScale} — {BUSINESS_PRESETS[businessType]?.label}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Zona Waktu &amp; Domisili</span>
                    <span className={styles.reviewValue}>{timezone} {city ? `• ${city}` : ''}</span>
                  </div>
                </div>
              </div>

              {/* Summary 3: Modul Terpilih */}
              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSectionTitle}>
                  <Sparkles size={16} style={{ color: 'var(--reg-brand)' }} />
                  <span>Paket Modul Siap Pakai ({selectedModules.length} Modul Terpilih)</span>
                </h3>
                <div className={styles.reviewModulePills}>
                  {selectedModules.map(modId => {
                    const mod = ALL_MODULES.find(m => m.id === modId);
                    return (
                      <span key={modId} className={styles.modulePill}>
                        <Check size={14} style={{ color: '#10b981' }} />
                        <span>{mod?.name || modId}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className={styles.bottomActions}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  <ChevronLeft size={16} />
                  <span>Kembali &amp; Ubah</span>
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={handleRegisterSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className={styles.spin} />
                      <span>Sedang Mengaktivasi Workspace...</span>
                    </>
                  ) : (
                    <>
                      <span>Aktivasi &amp; Masuk ke Workspace</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* STEP 5: REGISTRASI SUKSES & AUTO LOGIN                       */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {currentStep === 5 && registeredData && (
            <div className={styles.successContainer}>
              <div className={styles.successIconCircle}>
                <CheckCircle2 size={40} />
              </div>
              <h2 className={styles.stepHeading} style={{ fontSize: 28, marginBottom: 8 }}>
                Workspace Anda Siap Digunakan!
              </h2>
              <p className={styles.stepSubheading} style={{ maxWidth: 540 }}>
                Selamat datang di <strong>ANVIEO ERP</strong>. Database schema terisolasi untuk <strong>{registeredData.tenant.name}</strong> dan {registeredData.installed_modules?.length || selectedModules.length} modul operasional telah berhasil diinstal.
              </p>

              <div className={styles.workspaceUrlCard}>
                <Building2 size={20} style={{ color: 'var(--reg-brand)' }} />
                <span className={styles.workspaceUrl}>
                  https://{registeredData.tenant.slug}.anvieo.com
                </span>
              </div>

              <p style={{ fontSize: 13, color: 'var(--reg-text-sub)', margin: '8px 0 24px 0' }}>
                Otomatis mengalihkan ke Dashboard dalam <strong>{redirectCountdown}</strong> detik...
              </p>

              <button
                type="button"
                className={styles.btnPrimary}
                style={{ padding: '12px 32px', fontSize: 14 }}
                onClick={() => router.push('/dashboard')}
              >
                <span>Masuk ke Dashboard Sekarang</span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
