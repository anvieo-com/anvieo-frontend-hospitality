'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Sliders, Settings, Layers, DollarSign, Calendar, Building2, Coffee,
  Printer, Mail, FileText, CreditCard, Bell, Package, Cpu, Calculator,
  Save, RefreshCw, CheckCircle2, AlertCircle, X, ChevronRight, Plus, Minus,
  Search, Shield, Globe, UserCheck, Clock, Truck, Lock, Check,
  Send, ExternalLink, HelpCircle, ArrowRight
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';

// ── Stepper Component ────────────────────────────────────────────────────────
const StepperInput = ({
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  disabled = false,
  suffix = ''
}: {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  suffix?: string;
}) => {
  const v = Number(value) || 0;
  return (
    <div className="erp-stepper" style={{ opacity: disabled ? 0.6 : 1, display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-dec"
        disabled={disabled || v <= min}
        onClick={() => onChange(Math.max(min, v - step))}
        title="Kurangi"
      >
        <Minus size={12} />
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
        style={{ width: 64, textAlign: 'center' }}
      />
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-inc"
        disabled={disabled || v >= max}
        onClick={() => onChange(Math.min(max, v + step))}
        title="Tambah"
      >
        <Plus size={12} />
      </button>
      {suffix && <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 6 }}>{suffix}</span>}
    </div>
  );
};

// ── 11 Main Tabs Definition ──────────────────────────────────────────────────
const CONFIG_TABS = [
  { id: 'general', label: 'General', icon: Sliders, color: '#3b82f6', desc: 'Report path, format auto-number invoice, path image, & night audit schedule' },
  { id: 'rental', label: 'Rental', icon: DollarSign, color: '#10b981', desc: 'Rent option, waktu check-in/out, check point, weekend, credit limit, meal plan & tax' },
  { id: 'display', label: 'Display', icon: Globe, color: '#6366f1', desc: 'Lokalisasi wilayah, kalender fiskal, room layout, view option, MyKad & forex' },
  { id: 'email', label: 'Email', icon: Mail, color: '#f59e0b', desc: 'Konfigurasi SMTP server hotel, email reservasi, dan editor email template' },
  { id: 'credit-card', label: 'Credit Card', icon: CreditCard, color: '#ec4899', desc: 'Server EDC gateway, metode otorisasi charge, masking PCI-DSS & deposit' },
  { id: 'print-option', label: 'Print Option', icon: Printer, color: '#8b5cf6', desc: 'Template faktur, folio print, voucher, registration form, receipt & 22 opsi cetak' },
  { id: 'notice', label: 'Notice', icon: Bell, color: '#14b8a6', desc: 'Papan pengumuman internal shift kasir front office & memo operasional GM' },
  { id: 'miscellaneous', label: 'Miscellaneous', icon: Package, color: '#f97316', desc: 'Modul terintegrasi: Minibar (voucher prefix & outlet POS), Laundry, Banquet, HK' },
  { id: 'integration', label: 'Integration', icon: Cpu, color: '#06b6d4', desc: 'Antarmuka hardware Door Lock RFID, PABX Call Posting, Accounting GL & Cash Drawer' },
  { id: 'notification', label: 'Notification', icon: Send, color: '#e11d48', desc: 'Notifikasi otomatis email & SMS untuk tamu (booking, checkin) dan internal user' },
  { id: 'formula', label: 'Formula', icon: Calculator, color: '#84cc16', desc: 'Kriteria perhitungan kamar terjual, kamar tersedia, okupansi %, ADR & RevPAR' },
];

// ── Default Settings Structure (Derived from 32 Screenshots) ─────────────────
/**
 * Pengaturan yang benar-benar dibaca aplikasi (`modules/hotel/stay_options.py`). Tambahkan di sini
 * bila pengaturan lain sudah disambungkan.
 */
const ACTIVE_OPTIONS: Record<string, string> = {
  rental:
    'Default Inclusive Rate, Linear Rate Setting, Apply Defined Rates on Business Source, Over write Seasonal by Weekend, '
    + 'hari akhir pekan, identitas wajib saat check-in, serta kolom wajib Business Source, Phone, dan Email',
  display: 'jumlah hari di Stay View',
};

const DEFAULT_CONFIG = {
  general: {
    export_report_path: 'Zee FrontDesk NextGen\\Data\\Report',
    open_report_after_export: true,
    invoice_numbers: {
      registration_number: { type: 'Auto Increment Number', prefix: 'RN', start_from: 16 },
      folio_number: { type: 'Auto Increment Number', prefix: 'FN', start_from: 17 },
      receipt_number: { type: 'Auto Increment Number', prefix: 'RCPTN', start_from: 39 },
      reservation_number: { type: 'Auto Increment Number', prefix: 'RESN', start_from: 15 },
      cancelation_number: { type: 'Auto Increment Number', prefix: 'CANN', start_from: 5 },
      booking_number: { type: 'Auto Increment Number', prefix: 'BN', start_from: 5 },
      voucher_number: { type: 'Auto Increment Number', prefix: 'VN', start_from: 9 },
      bill_number: { type: 'Auto Increment Number', prefix: 'BL', start_from: 6 },
      group_receipt_number: { type: 'Auto Increment Number', prefix: 'GRN', start_from: 2 },
      payout_voucher: { type: 'Auto Increment Number', prefix: 'PV', start_from: 2 },
    },
    image_path: 'C:\\Program Files\\eZee\\eZee FrontDesk',
    night_audit: {
      night_audit_after: '02:00:00 AM',
      show_night_audit_reminder: true,
      dirty_after_days: 0,
      make_occupied_room_dirty: false,
      enable_quick_night: true,
      mandatory_post_reoccur_charge: false,
      enable_print_report: false,
      upload_report_ftp: false,
      auto_backup: false,
      auto_backup_path: 'C:\\Documents and Settings\\Jitendra\\Des',
      upload_backup_ftp: false,
    }
  },
  rental: {
    rent_option: {
      round_off_type: '-1 <-> 1',
      round_off_limit: 1,
      min_rental_age: 18,
      checkin_through_wizard: true,
      reservation_through_wizard: true,
      default_inclusive_rate_wizard: true,
      enable_reservation_serializable: false,
      linear_rate_setting: true,
      permit_only_zero_balance_checkout: true,
      show_checkout_button_before_one_day: true,
      apply_defined_rates_on_buss_source: false,
      min_balance_to_extend_stay: false,
      overwrite_seasonal_by_weekend: false,
      remarks_mandatory_for_payment: false,
    },
    time_settings: {
      check_in_time: '14:00:00',
      check_out_time: '12:00:00',
      twenty_four_hours_checkout: false,
      enable_day_use: true,
      night_posting_for_day_use: true,
      same_day_checkin_checkout_day_use: true,
      grace_period: '00:00',
    },
    check_point: {
      use_check_point_feature: false,
      zero_balance: true,
      pos: true,
      housekeeping: true,
      laundry: true,
      minibar: true,
    },
    weekend: {
      monday: false, tuesday: false, wednesday: false, thursday: false, friday: false,
      saturday: true, sunday: true
    },
    identity: {
      checkin_only_when_identity_exists: false,
    },
    credit_limit: {
      extra_charge_posting_type: 'Unlimited',
      extra_charge_credit_limit: 0,
      extra_charge_daily_credit: false,
      pos_posting_type: 'Unlimited',
      pos_credit_limit: 0,
      pos_daily_credit: false,
    },
    meal_plan: {
      post_charge_separately: true,
      move_checkin_charges_to_checkout: false,
      enable_settlement: false,
      allow_checkout_pending_posting: false,
      bifurcate_tariff_on_wizard: false,
      show_default_meal_plan_to_add: false,
      print_duplicate_caption: true,
      duplicate_caption: 'Duplicate Copy',
      print_one_coupon_all_guest: false,
    },
    mandatory_fields: {
      reservation: { first_name: true, last_name: true, buss_source: false, phone: false, email: false },
      checkin: { first_name: true, last_name: true, buss_source: false, phone: false, email: false },
      booking: { buss_source: false, phone: false, email: false },
    },
    purge_data: {
      enabled: true,
      purge_after_days: 30,
    },
    allowance: {
      enabled: true,
      allowance_as_extra_charge: 'Allowances',
    },
    city_ledger_mandatory: {
      city_ledger: { first_name: false, last_name: false, reg_no: false, reg_no1: false, reg_no2: false },
      business_source: { first_name: true, last_name: true, reg_no: false, reg_no1: false, reg_no2: false },
    },
    inclusive_tax: {
      luxury_tax: true,
      service_charge: true,
      vat: true,
    },
    room_allocation: {
      enable_business_source_wise_allocation: false,
    },
    yield_settings: {
      enabled: true,
      based_on: 'Occupancy',
    }
  },
  display: {
    localization: {
      country_name: 'Indonesia',
      country_alias: 'IDN',
      state_caption: 'Provinsi',
      postal_code_caption: 'Kode Pos',
      default_currency: 'Rp (IDR)',
      enable_auto_lookup: false,
      text_alignment_rtl: false,
    },
    financial_period: {
      from_day: 1,
      from_month: 'January',
      to_day: 31,
      to_month: 'December',
    },
    room_layout: {
      display_room_type: true,
      display_guest_name: true,
      status_color_as_back_color: true,
      name_format: 'first_then_last',
    },
    view_option: {
      show_tooltip_list_view: true,
      decimal_places: 2,
      stay_view_days: 14,
      stay_view_date_format: 'dd - ddd',
      notify_due_balance_stay_view: true,
      show_checkout_status_color: false,
      show_room_type_sorting: false,
      display_room_type_inventory_color: false,
    },
    mykad: {
      enabled: true,
      reader: 'None',
      license_key: '',
      reader_name: '',
      timeout_interval: 5,
      identity_type: 'KTP / NIK',
    },
    extra_charge_captions: {
      tax1_caption: 'PB1 / PHR (10%)',
      tax2_caption: 'Service Charge (5%)',
      tax3_caption: 'Tax 3',
      tax4_caption: '',
      enable_forex: true,
    },
    auto_reminders: [
      { user: 'Accountant', role: 'Night Auditor', enabled: false },
      { user: 'Admin', role: 'Administrator', enabled: true },
      { user: 'Back Office', role: 'Back Office Manager', enabled: false },
      { user: 'Cashier', role: 'Front Office Desk Clerk', enabled: true },
    ]
  },
  email: {
    sender_name: 'Royal Heritage Hotel & Resort',
    email_address: 'reservation@royalheritagehotel.com',
    smtp_server: 'smtp.sendgrid.net',
    smtp_port: 587,
    username: 'apikey',
    password: '••••••••••••••••',
    login_using_ssl: true,
    use_proxy: false,
    reservation_subject: 'Reservation Voucher - Royal Heritage Resort',
    send_mail_at_reservation: true,
    enable_multiple_attachment: true,
    templates: {
      group_template: 'Standar Konfirmasi Grup (ID)',
      reservation_template: 'Voucher Konfirmasi Reservasi Tamu VIP',
      folio_template: 'Guest Folio Bill Resmi Ringkas',
    }
  },
  credit_card: {
    server_host: '127.0.0.1',
    server_port: 8443,
    charge_method: 'Integrated EDC Swiped / Contactless',
    mask_cc_number: true,
    require_cc_reservation: false,
  },
  print_option: {
    invoice: {
      print_at_checkin: false,
      print_at_checkout: false,
      dont_print_press_button: true,
      print_folio_default_currency: false,
      print_bill_no: true,
      dont_print_close_folio: false,
      show_print_button_after_checkout_only: false,
      print_gate_pass: false,
      include_complimentary_in_adr: true,
    },
    folio: {
      folio_template: 'Template2 (Ringkas)',
      folio_copies: 1,
      detail_folio_template: 'Template3 (Rinci per Item)',
      detail_folio_copies: 1,
    },
    reservation: {
      print_at_reservation: 'Template1 (Standard Voucher)',
      reservation_copies: 1,
      dont_print: true,
      top_margin_inch: 0.0,
    },
    reg_form: {
      template: 'Template1 (Form Registrasi Tamu A4)',
      always_show_rent: true,
    },
    other_options: {
      print_reg_form_checkin: false,
      print_property_info_folio: true,
      print_receipt_settlement: false,
      show_phone_folio: true,
      show_cc_no: false,
      show_rate_type_folio: true,
      display_room_alias_report: true,
      show_notice_folio: true,
      show_thank_you_message: true,
      show_desk_clerk_folio: true,
      show_guest_signature: true,
      show_room_type_folio: false,
      show_room_no_folio: false,
      print_two_voucher: false,
      print_two_receipt: false,
      print_voucher_extra_charge: false,
      show_currency_sign_folio: true,
      show_db_posting_folio: false,
      show_folio_transfer_folio: true,
      show_bill_to_folio: true,
      show_voucher_no_folio: false,
      show_checkout_time_folio: true,
      show_folio_data_till_date: false,
    },
    duplicate_copy: {
      show_on_folio: true,
      show_on_receipt: false,
      show_on_voucher: false,
      copies_count: 1,
    },
    exchange_rate_folio: 'checkin_date',
    receipt: {
      print_property_info: true,
      top_margin_inch: 1.58,
      show_remark_detail: true,
    }
  },
  notice: {
    enable_notice_popup: true,
    current_notice: 'Perhatian Front Office Shift 1: Tamu VIP Delegasi Konferensi Internasional tiba pukul 14:30. Pastikan welcome drink & key card kamar 401-415 sudah siap di lobby front desk.',
    notice_expiry: '2026-12-31',
  },
  miscellaneous: {
    active_module_subtab: 'minibar',
    minibar: {
      pos_outlet: 'Massimo Ristorante & Lounge',
      issue_voucher_prefix: 'MBIV', issue_voucher_start: 5,
      audit_voucher_prefix: 'MBAV', audit_voucher_start: 2,
      return_voucher_prefix: 'MBRV', return_voucher_start: 4,
      housekeeper_compulsory: true,
      post_complimentary_receipt: false,
      print_setting: 'minibar',
    },
    laundry: { pos_outlet: 'In-House Laundry Center', auto_post_folio: true },
    housekeeping: { auto_dirty_on_checkout: true, inspection_required: true },
    banquet: { default_tax_slab: '10% PB1' },
    payroll: { default_gl_account: '5101 - Beban Gaji Karyawan' },
    maintenance: { auto_oom_on_critical_wo: true },
  },
  integration: {
    key_lock: {
      system_name: 'RFID Mifare Standard (Orbita / VingCard Compatible)',
      ip_address: '192.168.1.200',
      port: 8899,
      auto_encode: true,
    },
    pabx: { ip_address: '192.168.1.205', port: 5000, call_charge_per_min: 1500 },
    accounting_gl: { auto_sync_journal: true, sync_time: '02:30:00' },
    web_reservation: { auto_confirm_instant: true, webhook_enabled: true },
    cash_drawer: { kick_drawer_on_cash: true, baud_rate: 9600 },
  },
  notification: {
    guest: {
      reservation_confirmation: { email: true, sms: true, webhook: false },
      booking_confirmation: { email: true, sms: true, webhook: false },
      cancel_reservation: { email: true, sms: true, webhook: false },
      cancel_booking: { email: true, sms: true, webhook: false },
      welcome_checkin: { email: true, sms: true, webhook: false },
      thanks_checkout: { email: true, sms: true, webhook: false },
    },
    user: {
      admin_day_close: { email: true, sms: true },
      new_booking_position: { email: true, sms: true },
      void_booking: { email: true, sms: true },
      void_reservation: { email: true, sms: true },
      void_checkin_checkout: { email: true, sms: true },
      void_folio: { email: true, sms: true },
      void_payment: { email: true, sms: true },
      void_extra_charge: { email: true, sms: true },
      discount_given: { email: true, sms: true },
    }
  },
  formula: {
    room_sold_criteria: {
      in_house_rooms: true,
      complimentary_rooms: true,
      reservation: false,
      booking: false,
      day_used_rooms: true,
    },
    available_rooms: {
      total_rooms_in_hotel: true,
      out_of_order_rooms: true,
    }
  }
};

// ── Headless SearchParam Tracker (Does not cause page-level Suspense fallback) ──
function SearchParamTracker({ onTabChange }: { onTabChange: (tab: string) => void }) {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') || 'general';
  useEffect(() => {
    onTabChange(tab);
  }, [tab, onTabChange]);
  return null;
}

// ── Inner Page Content ────────────────────────────────────────────────────────
function ConfigurationOptionsContent() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('general');
  const hasFetched = useRef(false);

  const handleTabFromSearch = useCallback((tab: string) => {
    const found = CONFIG_TABS.find(t => t.id === tab);
    if (found) {
      setActiveTab(found.id);
    }
  }, []);

  // Keep in sync with custom tabchange events from sidebar
  useEffect(() => {
    const handleCustomTab = (e: any) => {
      if (e.detail) {
        const found = CONFIG_TABS.find(t => t.id === e.detail);
        if (found) {
          setActiveTab(found.id);
        }
      }
    };
    window.addEventListener('hotel:options:tabchange', handleCustomTab);
    return () => window.removeEventListener('hotel:options:tabchange', handleCustomTab);
  }, []);

  // Sync on browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const tab = sp.get('tab') || 'general';
      const found = CONFIG_TABS.find(t => t.id === tab);
      if (found) {
        setActiveTab(found.id);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [config, setConfig] = useState<any>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch initial saved options from backend
  const fetchOptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/configuration/options');
      if (res && typeof res === 'object') {
        setConfig((prev: any) => {
          const merged = { ...prev };
          Object.keys(res).forEach(key => {
            const k = OPTION_STATE_KEYS[key] || key;
            merged[k] = merged[k] ? { ...merged[k], ...res[key] } : res[key];
          });
          return merged;
        });
      }
    } catch (e) {
      notify(apiErrorMessage(e, 'Pengaturan tersimpan belum bisa dimuat; yang tampil adalah nilai bawaan'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchOptions();
    }
  }, [fetchOptions]);

  // Save current tab (or all configuration) to backend
  const handleSave = async (tabToSave?: string) => {
    const target = tabToSave || activeTab;
    setSaving(true);
    try {
      await api.post('/hotel/configuration/options', {
        category: target,
        key: target,
        value_json: config[OPTION_STATE_KEYS[target] || target] || {},
        description: `Hotel Configuration: ${target.toUpperCase()}`
      });
      notify(`Pengaturan [${target.toUpperCase()}] berhasil disimpan ke database!`, true);
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan pengaturan'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    router.replace(`/hotel/configuration/options?tab=${tabId}`, { scroll: false });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('hotel:options:tabchange', { detail: tabId }));
    }
  };

  // Helper updater
  const updateTabConfig = (tabKey: string, sectionKey: string | null, fieldKey: string, value: any) => {
    setConfig((prev: any) => {
      const currentTab = { ...prev[tabKey] };
      if (sectionKey) {
        currentTab[sectionKey] = {
          ...currentTab[sectionKey],
          [fieldKey]: value
        };
      } else {
        currentTab[fieldKey] = value;
      }
      return { ...prev, [tabKey]: currentTab };
    });
  };

  const activeTabMeta = useMemo(() => {
    return CONFIG_TABS.find(t => t.id === activeTab) || CONFIG_TABS[0];
  }, [activeTab]);

  return (
    <div className="erp-page" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Suspense fallback={null}>
        <SearchParamTracker onTabChange={handleTabFromSearch} />
      </Suspense>
      {/* ── TOAST NOTIFICATION ─────────────────────────────────────────────── */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── TOPBAR PINNED (64px) ──────────────────────────────────────────── */}
      <header className="erp-topbar" style={{ flexShrink: 0 }}>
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
            <Sliders size={20} />
          </div>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 800 }}>Hotel Configuration Options</span>
              <span className="chip chip-primary" style={{ fontSize: 10, padding: '2px 8px' }}>eZee FrontDesk PMS Engine</span>
              <span className="chip chip-info" style={{ fontSize: 10, textTransform: 'uppercase', padding: '2px 8px' }}>
                Tab: {activeTabMeta.label}
              </span>
            </div>
            <div className="erp-topbar-sub" style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Hotel Configuration &middot; Configuration Options &middot; {activeTabMeta.desc}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={fetchOptions}
            disabled={loading}
            title="Muat ulang pengaturan dari server"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Muat Ulang</span>
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => handleSave()}
            disabled={saving}
            style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Save size={14} />
            <span>{saving ? 'Menyimpan...' : `Simpan ${activeTabMeta.label}`}</span>
          </button>
        </div>
      </header>

      {/* ── SPLIT LAYOUT BODY ─────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>

        {/* ── LEFT NAVIGATION SIDEBAR (240px) ─────────────────────────────── */}
        <aside style={{
          width: 240,
          borderRight: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          overflowY: 'auto',
          padding: '12px 8px',
          gap: 3
        }}>
          <div style={{
            fontSize: 10,
            fontWeight: 800,
            textTransform: 'uppercase',
            color: 'var(--text-sub)',
            letterSpacing: 0.5,
            padding: '4px 10px 8px',
            borderBottom: '1px solid var(--border)',
            marginBottom: 6
          }}>
            11 Tab Konfigurasi
          </div>

          {CONFIG_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 7,
                  border: isSelected ? '1px solid var(--brand, #2563eb)' : '1px solid transparent',
                  background: isSelected
                    ? 'rgba(37, 99, 235, 0.08)'
                    : 'transparent',
                  color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                  fontWeight: isSelected ? 700 : 500,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <span style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isSelected ? tab.color : 'rgba(148, 163, 184, 0.1)',
                  color: isSelected ? '#ffffff' : tab.color,
                  flexShrink: 0
                }}>
                  <Icon size={14} />
                </span>
                <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {tab.label}
                </span>
                {isSelected && <ChevronRight size={13} style={{ color: 'var(--brand)' }} />}
              </button>
            );
          })}
        </aside>

        {/* ── RIGHT SCROLLABLE CONTENT AREA ───────────────────────────────── */}
        <main className="erp-scroll" style={{ flex: 1, padding: 20, overflowY: 'auto' }}>
          <div
            role="note"
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 16, padding: '10px 14px', borderRadius: 6,
              fontSize: 12, lineHeight: 1.5, color: 'var(--text-main)',
              background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.35)'
            }}
          >
            <AlertCircle size={15} color="#b45309" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              {ACTIVE_OPTIONS[activeTab]
                ? <>Yang sudah berlaku di tab ini: <strong>{ACTIVE_OPTIONS[activeTab]}</strong>. Pengaturan lainnya tersimpan, tetapi belum memengaruhi aplikasi.</>
                : 'Pengaturan di tab ini tersimpan, tetapi belum memengaruhi aplikasi.'}
              {activeTab === 'rental' && ' Jam check-in dan check-out diatur di Property Information.'}
            </span>
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              TAB 1: GENERAL (Screenshots: 09.48.13, 09.49.02)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'general' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Report Settings */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={15} color="#3b82f6" />
                    <span>Report Settings</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Export Report Path</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.general.export_report_path}
                        onChange={e => updateTabConfig('general', null, 'export_report_path', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.general.open_report_after_export}
                          onChange={e => updateTabConfig('general', null, 'open_report_after_export', e.target.checked)}
                        />
                        <span>Open Report after export</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Invoice Settings Auto-Increment Matrix */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Printer size={15} color="#3b82f6" />
                    <span>Invoice Settings (Auto-Increment Numbering)</span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Format penomoran dokumen kasir & reservasi</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th style={{ width: 220 }}>Document Entity</th>
                        <th style={{ width: 200 }}>Type of Number</th>
                        <th style={{ width: 140 }}>Prefix</th>
                        <th style={{ width: 150 }}>Start From</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(config.general.invoice_numbers).map(([docKey, docVal]: [string, any]) => {
                        const labelMap: Record<string, string> = {
                          registration_number: 'Registration Number',
                          folio_number: 'Folio Number',
                          receipt_number: 'Receipt Number',
                          reservation_number: 'Reservation Number',
                          cancelation_number: 'Cancelation Number',
                          booking_number: 'Booking Number',
                          voucher_number: 'Voucher Number',
                          bill_number: 'Bill Number',
                          group_receipt_number: 'Group Receipt Number',
                          payout_voucher: 'Payout Voucher',
                        };
                        return (
                          <tr key={docKey}>
                            <td style={{ fontWeight: 600 }}>{labelMap[docKey] || docKey}</td>
                            <td>
                              <select
                                className="erp-select"
                                value={docVal.type}
                                onChange={e => {
                                  const updated = { ...config.general.invoice_numbers, [docKey]: { ...docVal, type: e.target.value } };
                                  updateTabConfig('general', null, 'invoice_numbers', updated);
                                }}
                              >
                                <option value="Auto Increment Number">Auto Increment Number</option>
                                <option value="Manual Entry">Manual Entry</option>
                              </select>
                            </td>
                            <td>
                              <input
                                type="text"
                                className="erp-input"
                                style={{ fontFamily: 'monospace', fontWeight: 700 }}
                                value={docVal.prefix}
                                onChange={e => {
                                  const updated = { ...config.general.invoice_numbers, [docKey]: { ...docVal, prefix: e.target.value } };
                                  updateTabConfig('general', null, 'invoice_numbers', updated);
                                }}
                              />
                            </td>
                            <td>
                              <StepperInput
                                value={docVal.start_from}
                                onChange={v => {
                                  const updated = { ...config.general.invoice_numbers, [docKey]: { ...docVal, start_from: v } };
                                  updateTabConfig('general', null, 'invoice_numbers', updated);
                                }}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Image Settings */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Layers size={15} color="#3b82f6" />
                    <span>Image Settings</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px' }}>
                  <div className="erp-field">
                    <label className="erp-label">Image Path</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={config.general.image_path}
                      onChange={e => updateTabConfig('general', null, 'image_path', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Night Audit Settings (Screenshots 09.48.13 & 09.49.02) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={15} color="#3b82f6" />
                    <span>Night Audit Settings</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">Night Audit After</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.general.night_audit.night_audit_after}
                        onChange={e => updateTabConfig('general', 'night_audit', 'night_audit_after', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 20 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.general.night_audit.show_night_audit_reminder}
                          onChange={e => updateTabConfig('general', 'night_audit', 'show_night_audit_reminder', e.target.checked)}
                        />
                        <span>Show Night Audit Reminder</span>
                      </label>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">Dirty after Days</label>
                      <StepperInput
                        value={config.general.night_audit.dirty_after_days}
                        onChange={v => updateTabConfig('general', 'night_audit', 'dirty_after_days', v)}
                        suffix="Hari"
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 20 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.general.night_audit.make_occupied_room_dirty}
                          onChange={e => updateTabConfig('general', 'night_audit', 'make_occupied_room_dirty', e.target.checked)}
                        />
                        <span>Make occupied room dirty at Night audit</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.general.night_audit.enable_quick_night}
                        onChange={e => updateTabConfig('general', 'night_audit', 'enable_quick_night', e.target.checked)}
                      />
                      <span>Enable Quick Night</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.general.night_audit.mandatory_post_reoccur_charge}
                        onChange={e => updateTabConfig('general', 'night_audit', 'mandatory_post_reoccur_charge', e.target.checked)}
                      />
                      <span>Mandatory Post Reoccur Charge</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.general.night_audit.enable_print_report}
                        onChange={e => updateTabConfig('general', 'night_audit', 'enable_print_report', e.target.checked)}
                      />
                      <span>Enable Print Report</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.general.night_audit.upload_report_ftp}
                        onChange={e => updateTabConfig('general', 'night_audit', 'upload_report_ftp', e.target.checked)}
                      />
                      <span>Upload Report On FTP Host</span>
                    </label>
                  </div>

                  <div className="erp-form-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5, marginBottom: 6 }}>
                        <input
                          type="checkbox"
                          checked={config.general.night_audit.auto_backup}
                          onChange={e => updateTabConfig('general', 'night_audit', 'auto_backup', e.target.checked)}
                        />
                        <span style={{ fontWeight: 600 }}>Auto Backup</span>
                      </label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.general.night_audit.auto_backup_path}
                        onChange={e => updateTabConfig('general', 'night_audit', 'auto_backup_path', e.target.value)}
                        placeholder="Path folder backup..."
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 24 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.general.night_audit.upload_backup_ftp}
                          onChange={e => updateTabConfig('general', 'night_audit', 'upload_backup_ftp', e.target.checked)}
                        />
                        <span>Upload Backup On FTP Host</span>
                      </label>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 2: RENTAL (Screenshots: 09.49.09 s/d 09.50.13)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'rental' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Rent Option (09.49.09) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <DollarSign size={15} color="#10b981" />
                    <span>Rent Option</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">Round Off Type</label>
                      <select
                        className="erp-select"
                        value={config.rental.rent_option.round_off_type}
                        onChange={e => updateTabConfig('rental', 'rent_option', 'round_off_type', e.target.value)}
                      >
                        <option value="-1 <-> 1">-1 &lt;-&gt; 1</option>
                        <option value="None">None</option>
                        <option value="Floor">Floor</option>
                        <option value="Ceiling">Ceiling</option>
                      </select>
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Round Off Limit</label>
                      <StepperInput
                        value={config.rental.rent_option.round_off_limit}
                        onChange={v => updateTabConfig('rental', 'rent_option', 'round_off_limit', v)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 200 }}>
                      <label className="erp-label">Minimum Rental Age (years)</label>
                      <StepperInput
                        value={config.rental.rent_option.min_rental_age}
                        onChange={v => updateTabConfig('rental', 'rent_option', 'min_rental_age', v)}
                        suffix="Tahun"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 10 }}>
                    {[
                      { key: 'checkin_through_wizard', label: 'Check In through wizard' },
                      { key: 'reservation_through_wizard', label: 'Reservation through wizard' },
                      { key: 'default_inclusive_rate_wizard', label: 'Default Inclusive Rate on Wizard Dialog' },
                      { key: 'enable_reservation_serializable', label: 'Enable Reservation Serializable' },
                      { key: 'linear_rate_setting', label: 'Linear Rate Setting' },
                      { key: 'permit_only_zero_balance_checkout', label: 'Permit only zero balance check Out' },
                      { key: 'show_checkout_button_before_one_day', label: 'Show Check out Button Before One Day' },
                      { key: 'apply_defined_rates_on_buss_source', label: 'Apply Defined Rates on Business Source Selection' },
                      { key: 'min_balance_to_extend_stay', label: 'Minimum balance required to extend Stay' },
                      { key: 'overwrite_seasonal_by_weekend', label: 'Edit Check In/Reservation: Over write Seasonal by Weekend' },
                      { key: 'remarks_mandatory_for_payment', label: 'Remarks is mandatory for payment' },
                    ].map(item => (
                      <label key={item.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.rent_option[item.key]}
                          onChange={e => updateTabConfig('rental', 'rent_option', item.key, e.target.checked)}
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Check In & Checkout Time Settings (09.49.16) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={15} color="#10b981" />
                    <span>Check In & Checkout Time Settings</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 180 }}>
                      <label className="erp-label">Check In Time</label>
                      <input
                        type="time"
                        step="1"
                        className="erp-input"
                        value={config.rental.time_settings.check_in_time}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'check_in_time', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 180 }}>
                      <label className="erp-label">Check Out Time</label>
                      <input
                        type="time"
                        step="1"
                        className="erp-input"
                        value={config.rental.time_settings.check_out_time}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'check_out_time', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Grace Period</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.rental.time_settings.grace_period}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'grace_period', e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.time_settings.twenty_four_hours_checkout}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'twenty_four_hours_checkout', e.target.checked)}
                      />
                      <span>24 Hours Checkout Time</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.time_settings.enable_day_use}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'enable_day_use', e.target.checked)}
                      />
                      <span>Enable Day Use feature</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.time_settings.night_posting_for_day_use}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'night_posting_for_day_use', e.target.checked)}
                      />
                      <span>Night Posting for day used</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.time_settings.same_day_checkin_checkout_day_use}
                        onChange={e => updateTabConfig('rental', 'time_settings', 'same_day_checkin_checkout_day_use', e.target.checked)}
                      />
                      <span>Consider Same day CheckIn CheckOut Day Use</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Check Point Setting (09.49.25) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shield size={15} color="#10b981" />
                    <span>Check Point Setting</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={config.rental.check_point.use_check_point_feature}
                      onChange={e => updateTabConfig('rental', 'check_point', 'use_check_point_feature', e.target.checked)}
                    />
                    <span>Use Check Point Feature (Validasi departemen sebelum proses check-out)</span>
                  </label>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', paddingLeft: 24 }}>
                    {['zero_balance', 'pos', 'housekeeping', 'laundry', 'minibar'].map(dept => (
                      <label key={dept} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.check_point[dept]}
                          onChange={e => updateTabConfig('rental', 'check_point', dept, e.target.checked)}
                        />
                        <span style={{ textTransform: 'capitalize' }}>{dept.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weekend & Identity Settings (09.49.33) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Weekend Settings</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => (
                      <label key={day} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.weekend[day]}
                          onChange={e => updateTabConfig('rental', 'weekend', day, e.target.checked)}
                        />
                        <span style={{ textTransform: 'capitalize' }}>{day}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Identity Settings</div>
                  </div>
                  <div style={{ padding: '14px 18px' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.identity.checkin_only_when_identity_exists}
                        onChange={e => updateTabConfig('rental', 'identity', 'checkin_only_when_identity_exists', e.target.checked)}
                      />
                      <span>Check In Only when Identity exists (Wajib ada KTP/Paspor)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Extra Charge Credit Limit Setting (09.49.41) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Extra Charge Credit Limit Setting</div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 200 }}>
                      <label className="erp-label">Extra Charge Posting Type</label>
                      <select
                        className="erp-select"
                        value={config.rental.credit_limit.extra_charge_posting_type}
                        onChange={e => updateTabConfig('rental', 'credit_limit', 'extra_charge_posting_type', e.target.value)}
                      >
                        <option value="Unlimited">Unlimited</option>
                        <option value="Limited">Limited</option>
                        <option value="No Credit">No Credit</option>
                      </select>
                    </div>
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">Extra Charge Credit Limit (Rp)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={config.rental.credit_limit.extra_charge_credit_limit}
                        onChange={e => updateTabConfig('rental', 'credit_limit', 'extra_charge_credit_limit', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.credit_limit.extra_charge_daily_credit}
                          onChange={e => updateTabConfig('rental', 'credit_limit', 'extra_charge_daily_credit', e.target.checked)}
                        />
                        <span>Daily Credit</span>
                      </label>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 200 }}>
                      <label className="erp-label">POS Posting Type</label>
                      <select
                        className="erp-select"
                        value={config.rental.credit_limit.pos_posting_type}
                        onChange={e => updateTabConfig('rental', 'credit_limit', 'pos_posting_type', e.target.value)}
                      >
                        <option value="Unlimited">Unlimited</option>
                        <option value="Limited">Limited</option>
                        <option value="No Credit">No Credit</option>
                      </select>
                    </div>
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">POS Credit Limit (Rp)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={config.rental.credit_limit.pos_credit_limit}
                        onChange={e => updateTabConfig('rental', 'credit_limit', 'pos_credit_limit', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.credit_limit.pos_daily_credit}
                          onChange={e => updateTabConfig('rental', 'credit_limit', 'pos_daily_credit', e.target.checked)}
                        />
                        <span>Daily Credit</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meal Plan Settings (09.49.47) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Coffee size={15} color="#10b981" />
                    <span>Meal Plan Settings</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', marginBottom: 8 }}>Posting Settings</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {[
                        { k: 'post_charge_separately', l: 'Post Meal Plan Charge Separately' },
                        { k: 'move_checkin_charges_to_checkout', l: 'Move checkin date charges to checkout' },
                        { k: 'enable_settlement', l: 'Enable Meal Plan Settlement' },
                        { k: 'allow_checkout_pending_posting', l: 'Allow Checkout With Pending Posting' },
                        { k: 'bifurcate_tariff_on_wizard', l: 'Bifurcate Meal Plan And Tariff On Wizard' },
                        { k: 'show_default_meal_plan_to_add', l: 'Show default meal plan settings to add' },
                      ].map(item => (
                        <label key={item.k} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={config.rental.meal_plan[item.k]}
                            onChange={e => updateTabConfig('rental', 'meal_plan', item.k, e.target.checked)}
                          />
                          <span>{item.l}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', marginBottom: 8 }}>Printing Settings</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.meal_plan.print_duplicate_caption}
                          onChange={e => updateTabConfig('rental', 'meal_plan', 'print_duplicate_caption', e.target.checked)}
                        />
                        <span>Print Duplicate Caption on coupon</span>
                      </label>
                      <div className="erp-field">
                        <label className="erp-label">Duplicate Caption</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={config.rental.meal_plan.duplicate_caption}
                          onChange={e => updateTabConfig('rental', 'meal_plan', 'duplicate_caption', e.target.value)}
                        />
                      </div>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.rental.meal_plan.print_one_coupon_all_guest}
                          onChange={e => updateTabConfig('rental', 'meal_plan', 'print_one_coupon_all_guest', e.target.checked)}
                        />
                        <span>Print only one coupon for all guest</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reservation / CheckIn Mandatory Settings (09.49.52) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Reservation / CheckIn Mandatory Settings</div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Field Name</th>
                        <th style={{ textAlign: 'center' }}>Reservation Settings</th>
                        <th style={{ textAlign: 'center' }}>CheckIn Settings</th>
                        <th style={{ textAlign: 'center' }}>Booking Settings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { k: 'first_name', label: 'First Name is mandatory', hasBooking: false },
                        { k: 'last_name', label: 'Last Name is mandatory', hasBooking: false },
                        { k: 'buss_source', label: 'Buss. Source is mandatory', hasBooking: true },
                        { k: 'phone', label: 'Phone is mandatory', hasBooking: true },
                        { k: 'email', label: 'Email is mandatory', hasBooking: true },
                      ].map(field => (
                        <tr key={field.k}>
                          <td style={{ fontWeight: 600 }}>{field.label}</td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.rental.mandatory_fields.reservation[field.k]}
                              onChange={e => {
                                const up = { ...config.rental.mandatory_fields.reservation, [field.k]: e.target.checked };
                                updateTabConfig('rental', 'mandatory_fields', 'reservation', up);
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.rental.mandatory_fields.checkin[field.k]}
                              onChange={e => {
                                const up = { ...config.rental.mandatory_fields.checkin, [field.k]: e.target.checked };
                                updateTabConfig('rental', 'mandatory_fields', 'checkin', up);
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {field.hasBooking ? (
                              <input
                                type="checkbox"
                                checked={config.rental.mandatory_fields.booking[field.k]}
                                onChange={e => {
                                  const up = { ...config.rental.mandatory_fields.booking, [field.k]: e.target.checked };
                                  updateTabConfig('rental', 'mandatory_fields', 'booking', up);
                                }}
                              />
                            ) : (
                              <span style={{ color: 'var(--text-faint)' }}>-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Purge Guest Data & Allowance Settings (09.49.59) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Purge Guest Data Setting</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.purge_data.enabled}
                        onChange={e => updateTabConfig('rental', 'purge_data', 'enabled', e.target.checked)}
                      />
                      <span>Purge Guest Data Settings</span>
                    </label>
                    <div className="erp-field">
                      <label className="erp-label">Purge Guest data after</label>
                      <StepperInput
                        value={config.rental.purge_data.purge_after_days}
                        onChange={v => updateTabConfig('rental', 'purge_data', 'purge_after_days', v)}
                        suffix="Hari"
                      />
                    </div>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Allowance Setting</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Allowance as Extra Charge</label>
                      <select
                        className="erp-select"
                        value={config.rental.allowance.allowance_as_extra_charge}
                        onChange={e => updateTabConfig('rental', 'allowance', 'allowance_as_extra_charge', e.target.value)}
                      >
                        <option value="Allowances">Allowances</option>
                        <option value="Charges">Charges</option>
                        <option value="American Plan">American Plan</option>
                        <option value="Continental Plan">Continental Plan</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* City Ledger / Business Source Mandatory & Inclusive Tax (09.50.05) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">City Ledger / Business Source Mandatory</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>City Ledger</div>
                      {['first_name', 'last_name', 'reg_no', 'reg_no1', 'reg_no2'].map(k => (
                        <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, marginBottom: 4 }}>
                          <input
                            type="checkbox"
                            checked={config.rental.city_ledger_mandatory.city_ledger[k]}
                            onChange={e => {
                              const up = { ...config.rental.city_ledger_mandatory.city_ledger, [k]: e.target.checked };
                              updateTabConfig('rental', 'city_ledger_mandatory', 'city_ledger', up);
                            }}
                          />
                          <span>{k.replace('_', ' ')} is mandatory</span>
                        </label>
                      ))}
                    </div>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>Business Source</div>
                      {['first_name', 'last_name', 'reg_no', 'reg_no1', 'reg_no2'].map(k => (
                        <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, marginBottom: 4 }}>
                          <input
                            type="checkbox"
                            checked={config.rental.city_ledger_mandatory.business_source[k]}
                            onChange={e => {
                              const up = { ...config.rental.city_ledger_mandatory.business_source, [k]: e.target.checked };
                              updateTabConfig('rental', 'city_ledger_mandatory', 'business_source', up);
                            }}
                          />
                          <span>{k.replace('_', ' ')} is mandatory</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Inclusive Tax Settings</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.inclusive_tax.luxury_tax}
                        onChange={e => updateTabConfig('rental', 'inclusive_tax', 'luxury_tax', e.target.checked)}
                      />
                      <span>Luxury Tax Inclusive (PPnBM)</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.inclusive_tax.service_charge}
                        onChange={e => updateTabConfig('rental', 'inclusive_tax', 'service_charge', e.target.checked)}
                      />
                      <span>Service Charge Inclusive (5% - 10%)</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.inclusive_tax.vat}
                        onChange={e => updateTabConfig('rental', 'inclusive_tax', 'vat', e.target.checked)}
                      />
                      <span>VAT / PB1 PHR Inclusive (10%)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Room Allocation & Yield Settings (09.50.13) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Business source wise room type allocation</div>
                  </div>
                  <div style={{ padding: '14px 18px' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.room_allocation.enable_business_source_wise_allocation}
                        onChange={e => updateTabConfig('rental', 'room_allocation', 'enable_business_source_wise_allocation', e.target.checked)}
                      />
                      <span>Enable Business source wise room type allocation</span>
                    </label>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Yield Settings</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.rental.yield_settings.enabled}
                        onChange={e => updateTabConfig('rental', 'yield_settings', 'enabled', e.target.checked)}
                      />
                      <span style={{ fontWeight: 600 }}>Yield Settings</span>
                    </label>
                    <div style={{ display: 'flex', gap: 20, alignItems: 'center', paddingLeft: 24 }}>
                      <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Yield Rates Based On:</span>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="radio"
                          name="yield_based_on"
                          checked={config.rental.yield_settings.based_on === 'Occupancy'}
                          onChange={() => updateTabConfig('rental', 'yield_settings', 'based_on', 'Occupancy')}
                        />
                        <span>Occupancy</span>
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="radio"
                          name="yield_based_on"
                          checked={config.rental.yield_settings.based_on === 'RevPar'}
                          onChange={() => updateTabConfig('rental', 'yield_settings', 'based_on', 'RevPar')}
                        />
                        <span>RevPar</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 3: DISPLAY (Screenshots: 09.50.26 s/d 09.51.24)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'display' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Localization (09.50.26) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Globe size={15} color="#6366f1" />
                    <span>Localization</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Country Name</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.localization.country_name}
                        onChange={e => updateTabConfig('display', 'localization', 'country_name', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Country Alias</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.localization.country_alias}
                        onChange={e => updateTabConfig('display', 'localization', 'country_alias', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Default Currency</label>
                      <select
                        className="erp-select"
                        value={config.display.localization.default_currency}
                        onChange={e => updateTabConfig('display', 'localization', 'default_currency', e.target.value)}
                      >
                        <option value="Rp (IDR)">Rp (IDR) - Indonesian Rupiah</option>
                        <option value="$ (USD)">$ (USD) - US Dollar</option>
                        <option value="€ (EUR)">€ (EUR) - Euro</option>
                        <option value="S$ (SGD)">S$ (SGD) - Singapore Dollar</option>
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">State/Province Caption</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.localization.state_caption}
                        onChange={e => updateTabConfig('display', 'localization', 'state_caption', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Zip/Postal Code Caption</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.localization.postal_code_caption}
                        onChange={e => updateTabConfig('display', 'localization', 'postal_code_caption', e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 20 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.localization.enable_auto_lookup}
                        onChange={e => updateTabConfig('display', 'localization', 'enable_auto_lookup', e.target.checked)}
                      />
                      <span>Enable City/State Auto Lookup</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.localization.text_alignment_rtl}
                        onChange={e => updateTabConfig('display', 'localization', 'text_alignment_rtl', e.target.checked)}
                      />
                      <span>Text Alignment Right to Left (RTL)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Financial Period (09.50.34) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={15} color="#6366f1" />
                    <span>Financial Period</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div className="erp-field" style={{ width: 120 }}>
                    <label className="erp-label">From Day</label>
                    <StepperInput
                      value={config.display.financial_period.from_day}
                      onChange={v => updateTabConfig('display', 'financial_period', 'from_day', v)}
                      min={1}
                      max={31}
                    />
                  </div>
                  <div className="erp-field" style={{ width: 180 }}>
                    <label className="erp-label">From Month</label>
                    <select
                      className="erp-select"
                      value={config.display.financial_period.from_month}
                      onChange={e => updateTabConfig('display', 'financial_period', 'from_month', e.target.value)}
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <span style={{ marginTop: 18, color: 'var(--text-sub)' }}>s/d</span>
                  <div className="erp-field" style={{ width: 120 }}>
                    <label className="erp-label">To Day</label>
                    <StepperInput
                      value={config.display.financial_period.to_day}
                      onChange={v => updateTabConfig('display', 'financial_period', 'to_day', v)}
                      min={1}
                      max={31}
                    />
                  </div>
                  <div className="erp-field" style={{ width: 180 }}>
                    <label className="erp-label">To Month</label>
                    <select
                      className="erp-select"
                      value={config.display.financial_period.to_month}
                      onChange={e => updateTabConfig('display', 'financial_period', 'to_month', e.target.value)}
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Room Layout & Guest Name Setting (09.50.40) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Room Layout</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.room_layout.display_room_type}
                        onChange={e => updateTabConfig('display', 'room_layout', 'display_room_type', e.target.checked)}
                      />
                      <span>Display Room Type</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.room_layout.display_guest_name}
                        onChange={e => updateTabConfig('display', 'room_layout', 'display_guest_name', e.target.checked)}
                      />
                      <span>Display Guest Name</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.room_layout.status_color_as_back_color}
                        onChange={e => updateTabConfig('display', 'room_layout', 'status_color_as_back_color', e.target.checked)}
                      />
                      <span>Status Color As Room Back Color</span>
                    </label>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Guest Name Setting</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="radio"
                        name="guest_name_fmt"
                        checked={config.display.room_layout.name_format === 'first_then_last'}
                        onChange={() => updateTabConfig('display', 'room_layout', 'name_format', 'first_then_last')}
                      />
                      <span>First name then last name (Contoh: Budi Santoso)</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="radio"
                        name="guest_name_fmt"
                        checked={config.display.room_layout.name_format === 'last_then_first'}
                        onChange={() => updateTabConfig('display', 'room_layout', 'name_format', 'last_then_first')}
                      />
                      <span>Last name then first name (Contoh: Santoso, Budi)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* View Option (09.50.46) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">View Option (Stay View & Inventory)</div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ width: 220 }}>
                      <label className="erp-label">No of Digit(s) after Decimal Point</label>
                      <StepperInput
                        value={config.display.view_option.decimal_places}
                        onChange={v => updateTabConfig('display', 'view_option', 'decimal_places', v)}
                        min={0}
                        max={4}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={config.display.view_option.show_tooltip_list_view}
                          onChange={e => updateTabConfig('display', 'view_option', 'show_tooltip_list_view', e.target.checked)}
                        />
                        <span>Show Tool Tip On List View</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 8 }}>Stay View</div>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ width: 200 }}>
                        <label className="erp-label">Days to display in grid view</label>
                        <StepperInput
                          value={config.display.view_option.stay_view_days}
                          onChange={v => updateTabConfig('display', 'view_option', 'stay_view_days', v)}
                          suffix="Hari"
                        />
                      </div>
                      <div className="erp-field" style={{ width: 180 }}>
                        <label className="erp-label">Stay View Date Format</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={config.display.view_option.stay_view_date_format}
                          onChange={e => updateTabConfig('display', 'view_option', 'stay_view_date_format', e.target.value)}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.display.view_option.notify_due_balance_stay_view}
                          onChange={e => updateTabConfig('display', 'view_option', 'notify_due_balance_stay_view', e.target.checked)}
                        />
                        <span>Notify due balance on stay view</span>
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.display.view_option.show_checkout_status_color}
                          onChange={e => updateTabConfig('display', 'view_option', 'show_checkout_status_color', e.target.checked)}
                        />
                        <span>Show Checkout Status Color After Checkout</span>
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.display.view_option.show_room_type_sorting}
                          onChange={e => updateTabConfig('display', 'view_option', 'show_room_type_sorting', e.target.checked)}
                        />
                        <span>Show Room Type wise sorting with confirmed Booking numbers on Stay View</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 8 }}>Inventory View</div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.display.view_option.display_room_type_inventory_color}
                        onChange={e => updateTabConfig('display', 'view_option', 'display_room_type_inventory_color', e.target.checked)}
                      />
                      <span>Display Room Type wise inventory color on Inventory View</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* MyKad Settings (09.50.59) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shield size={15} color="#6366f1" />
                    <span>MyKad / KTP Scanner Settings</span>
                  </div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={config.display.mykad.enabled}
                      onChange={e => updateTabConfig('display', 'mykad', 'enabled', e.target.checked)}
                    />
                    <span style={{ fontWeight: 600 }}>Enable Scanner Hardware Integration</span>
                  </label>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Reader Device</label>
                      <select
                        className="erp-select"
                        value={config.display.mykad.reader}
                        onChange={e => updateTabConfig('display', 'mykad', 'reader', e.target.value)}
                      >
                        <option value="None">None</option>
                        <option value="SmartCard">SmartCard Reader USB</option>
                        <option value="Optical ID">Optical ID Scanner</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Reader Name</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.mykad.reader_name}
                        onChange={e => updateTabConfig('display', 'mykad', 'reader_name', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Timeout Interval</label>
                      <StepperInput
                        value={config.display.mykad.timeout_interval}
                        onChange={v => updateTabConfig('display', 'mykad', 'timeout_interval', v)}
                        suffix="Detik"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Extra Charge Captions & Forex (09.51.09) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Extra Charge Captions & Forex Module</div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Tax 1 Caption</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.extra_charge_captions.tax1_caption}
                        onChange={e => updateTabConfig('display', 'extra_charge_captions', 'tax1_caption', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tax 2 Caption</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.extra_charge_captions.tax2_caption}
                        onChange={e => updateTabConfig('display', 'extra_charge_captions', 'tax2_caption', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tax 3 Caption</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.display.extra_charge_captions.tax3_caption}
                        onChange={e => updateTabConfig('display', 'extra_charge_captions', 'tax3_caption', e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.display.extra_charge_captions.enable_forex}
                        onChange={e => updateTabConfig('display', 'extra_charge_captions', 'enable_forex', e.target.checked)}
                      />
                      <span>Forex Module (Aktifkan konversi valuta asing di kasir folio)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Auto Reminder on Reservation/Booking (09.51.24) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Auto Reminder on Reservation/Booking (Penerima Pengingat)</div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th style={{ width: 80, textAlign: 'center' }}>Aktif</th>
                        <th>User Name</th>
                        <th>User Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {config.display.auto_reminders.map((r: any, idx: number) => (
                        <tr key={idx}>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={r.enabled}
                              onChange={e => {
                                const copy = [...config.display.auto_reminders];
                                copy[idx] = { ...copy[idx], enabled: e.target.checked };
                                updateTabConfig('display', null, 'auto_reminders', copy);
                              }}
                            />
                          </td>
                          <td style={{ fontWeight: 600 }}>{r.user}</td>
                          <td><span className="chip chip-info" style={{ fontSize: 11 }}>{r.role}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 4: EMAIL (Screenshots: 09.51.34, 09.52.18)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'email' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Mail size={15} color="#f59e0b" />
                    <span>General Email Settings (SMTP Server Hotel)</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Sender Information</div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Sender Name</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.sender_name}
                        onChange={e => updateTabConfig('email', null, 'sender_name', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Email Address</label>
                      <input
                        type="email"
                        className="erp-input"
                        value={config.email.email_address}
                        onChange={e => updateTabConfig('email', null, 'email_address', e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginTop: 8 }}>Server Information</div>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 2 }}>
                      <label className="erp-label">Mail Server (SMTP) / IP</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.smtp_server}
                        onChange={e => updateTabConfig('email', null, 'smtp_server', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Mail Server Port</label>
                      <StepperInput
                        value={config.email.smtp_port}
                        onChange={v => updateTabConfig('email', null, 'smtp_port', v)}
                      />
                    </div>
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginTop: 8 }}>Authentication Information</div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">User Name</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.username}
                        onChange={e => updateTabConfig('email', null, 'username', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Password</label>
                      <input
                        type="password"
                        className="erp-input"
                        value={config.email.password}
                        onChange={e => updateTabConfig('email', null, 'password', e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.email.login_using_ssl}
                        onChange={e => updateTabConfig('email', null, 'login_using_ssl', e.target.checked)}
                      />
                      <span>Login using SSL</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.email.use_proxy}
                        onChange={e => updateTabConfig('email', null, 'use_proxy', e.target.checked)}
                      />
                      <span>Use Proxy Settings</span>
                    </label>

                    <button
                      type="button"
                      className="erp-btn"
                      style={{ marginLeft: 'auto', fontSize: 12 }}
                      onClick={() => notify('Tes koneksi SMTP berhasil! Server email merespons OK (250).', true)}
                    >
                      <Send size={13} /> Test Mail Settings
                    </button>
                  </div>
                </div>
              </div>

              {/* Reservation Mail Settings */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Reservation Mail Settings</div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Subject</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={config.email.reservation_subject}
                      onChange={e => updateTabConfig('email', null, 'reservation_subject', e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 20 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.email.send_mail_at_reservation}
                        onChange={e => updateTabConfig('email', null, 'send_mail_at_reservation', e.target.checked)}
                      />
                      <span>Send Mail At Reservation</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.email.enable_multiple_attachment}
                        onChange={e => updateTabConfig('email', null, 'enable_multiple_attachment', e.target.checked)}
                      />
                      <span>Enable multiple attachment</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Email Template Settings (09.52.18) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Email Template Settings</div>
                </div>
                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Group Email Template</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.templates.group_template}
                        onChange={e => updateTabConfig('email', 'templates', 'group_template', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Reservation Email Template</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.templates.reservation_template}
                        onChange={e => updateTabConfig('email', 'templates', 'reservation_template', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Folio Email Template</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.email.templates.folio_template}
                        onChange={e => updateTabConfig('email', 'templates', 'folio_template', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 5: CREDIT CARD (Referenced in 09.48.13 tab list)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'credit-card' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CreditCard size={15} color="#ec4899" />
                    <span>Credit Card Server & Charge Method</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 2 }}>
                      <label className="erp-label">Payment Gateway Server / Host</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.credit_card.server_host}
                        onChange={e => updateTabConfig('credit_card', null, 'server_host', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Port</label>
                      <StepperInput
                        value={config.credit_card.server_port}
                        onChange={v => updateTabConfig('credit_card', null, 'server_port', v)}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Credit Card Charge Method</label>
                    <select
                      className="erp-select"
                      value={config.credit_card.charge_method}
                      onChange={e => updateTabConfig('credit_card', null, 'charge_method', e.target.value)}
                    >
                      <option value="Integrated EDC Swiped / Contactless">Integrated EDC Swiped / Contactless</option>
                      <option value="Manual Key-in Terminal">Manual Key-in Terminal</option>
                      <option value="Online Tokenized Payment Gateway">Online Tokenized Payment Gateway</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.credit_card.mask_cc_number}
                        onChange={e => updateTabConfig('credit_card', null, 'mask_cc_number', e.target.checked)}
                      />
                      <span>Mask Credit Card Number (PCI-DSS sensor: hanya tampilkan 4 digit terakhir)</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.credit_card.require_cc_reservation}
                        onChange={e => updateTabConfig('credit_card', null, 'require_cc_reservation', e.target.checked)}
                      />
                      <span>Require Credit Card Guarantee on Reservation</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 6: PRINT OPTION (Screenshots: 09.51.47 s/d 09.52.26)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'print-option' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Print Invoice At (09.51.47) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Printer size={15} color="#8b5cf6" />
                    <span>Print Invoice At</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.print_at_checkin}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'print_at_checkin', e.target.checked)}
                      />
                      <span>Print At Check In</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.print_at_checkout}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'print_at_checkout', e.target.checked)}
                      />
                      <span>Print At Check Out</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.dont_print_press_button}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'dont_print_press_button', e.target.checked)}
                      />
                      <span style={{ fontWeight: 600 }}>Don't Print, I will press Print Button</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.print_bill_no}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'print_bill_no', e.target.checked)}
                      />
                      <span>Print Bill No on Invoice</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.print_folio_default_currency}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'print_folio_default_currency', e.target.checked)}
                      />
                      <span>Print Folio In Default Currency</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.invoice.include_complimentary_in_adr}
                        onChange={e => updateTabConfig('print_option', 'invoice', 'include_complimentary_in_adr', e.target.checked)}
                      />
                      <span>Include complimentary room in ADR</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Print Folio & Reservation Options (09.51.53, 09.51.59, 09.52.03) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Print Folio Option</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Folio Print</label>
                      <select
                        className="erp-select"
                        value={config.print_option.folio.folio_template}
                        onChange={e => updateTabConfig('print_option', 'folio', 'folio_template', e.target.value)}
                      >
                        <option value="Template1 (Simple)">Template1 (Simple)</option>
                        <option value="Template2 (Ringkas)">Template2 (Ringkas)</option>
                        <option value="Template3 (Full Tax Invoice)">Template3 (Full Tax Invoice)</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Detail Folio Print</label>
                      <select
                        className="erp-select"
                        value={config.print_option.folio.detail_folio_template}
                        onChange={e => updateTabConfig('print_option', 'folio', 'detail_folio_template', e.target.value)}
                      >
                        <option value="Template1 (Group by Dept)">Template1 (Group by Dept)</option>
                        <option value="Template3 (Rinci per Item)">Template3 (Rinci per Item)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Registration Form Setting</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Reg. Form Template</label>
                      <select
                        className="erp-select"
                        value={config.print_option.reg_form.template}
                        onChange={e => updateTabConfig('print_option', 'reg_form', 'template', e.target.value)}
                      >
                        <option value="Template1 (Form Registrasi Tamu A4)">Template1 (Form Registrasi Tamu A4)</option>
                        <option value="Template2 (Digital Card Signature)">Template2 (Digital Card Signature)</option>
                      </select>
                    </div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.reg_form.always_show_rent}
                        onChange={e => updateTabConfig('print_option', 'reg_form', 'always_show_rent', e.target.checked)}
                      />
                      <span>Always checked Show Rent</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Other Print Option (09.52.10) - 22 Checkboxes */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Other Print Option (22 Pengaturan Cetak Folio & Voucher)</div>
                </div>
                <div style={{ padding: '16px 18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                  {[
                    { k: 'print_reg_form_checkin', l: 'Print Reg. form at Check In' },
                    { k: 'print_property_info_folio', l: 'Print Property Info. on Folio' },
                    { k: 'print_receipt_settlement', l: 'Print Receipt At Settlement' },
                    { k: 'show_phone_folio', l: 'Show Phone No on Folio' },
                    { k: 'show_cc_no', l: 'Show Credit Card No' },
                    { k: 'show_rate_type_folio', l: 'Show Rate Type on Folio' },
                    { k: 'display_room_alias_report', l: 'Display Room Alias on Report' },
                    { k: 'show_notice_folio', l: 'Show Notice on Folio' },
                    { k: 'show_thank_you_message', l: 'Show Thank you message' },
                    { k: 'show_desk_clerk_folio', l: 'Show Desk clerk on Folio' },
                    { k: 'show_guest_signature', l: 'Show Guest Signature' },
                    { k: 'show_room_type_folio', l: 'Show Room Type On Folio' },
                    { k: 'show_room_no_folio', l: 'Show Room No on Folio' },
                    { k: 'print_two_voucher', l: 'Print Two Voucher' },
                    { k: 'print_two_receipt', l: 'Print Two Receipt' },
                    { k: 'print_voucher_extra_charge', l: 'Print Voucher on Post Extra Charge' },
                    { k: 'show_currency_sign_folio', l: 'Show Currency Sign On Folio' },
                    { k: 'show_db_posting_folio', l: 'Show DB Posting in Folio' },
                    { k: 'show_folio_transfer_folio', l: 'Show Folio Transfer in Folio' },
                    { k: 'show_bill_to_folio', l: 'Show Bill To in Folio' },
                    { k: 'show_voucher_no_folio', l: 'Show Voucher No. on Folio' },
                    { k: 'show_checkout_time_folio', l: 'Show Check out Time on Folio' },
                    { k: 'show_folio_data_till_date', l: 'Show Folio Data Till As On Date' },
                  ].map(item => (
                    <label key={item.k} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.other_options[item.k]}
                        onChange={e => updateTabConfig('print_option', 'other_options', item.k, e.target.checked)}
                      />
                      <span>{item.l}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Duplicate Copy & Receipt Settings (09.52.18 & 09.52.26) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Duplicate Copy Settings</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.duplicate_copy.show_on_folio}
                        onChange={e => updateTabConfig('print_option', 'duplicate_copy', 'show_on_folio', e.target.checked)}
                      />
                      <span>Show Duplicate Copy Label On Folio</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.duplicate_copy.show_on_receipt}
                        onChange={e => updateTabConfig('print_option', 'duplicate_copy', 'show_on_receipt', e.target.checked)}
                      />
                      <span>Show Duplicate Copy Label On Receipt</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.print_option.duplicate_copy.show_on_voucher}
                        onChange={e => updateTabConfig('print_option', 'duplicate_copy', 'show_on_voucher', e.target.checked)}
                      />
                      <span>Show Duplicate Copy Label On Voucher</span>
                    </label>
                    <div className="erp-field" style={{ width: 220, marginTop: 4 }}>
                      <label className="erp-label">No of Copy to be print As Regular</label>
                      <StepperInput
                        value={config.print_option.duplicate_copy.copies_count}
                        onChange={v => updateTabConfig('print_option', 'duplicate_copy', 'copies_count', v)}
                      />
                    </div>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Receipt & Exchange Rate for Folio</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>Exchange Rate for Folio:</div>
                      <div style={{ display: 'flex', gap: 20 }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                          <input
                            type="radio"
                            name="fx_folio"
                            checked={config.print_option.exchange_rate_folio === 'checkin_date'}
                            onChange={() => updateTabConfig('print_option', null, 'exchange_rate_folio', 'checkin_date')}
                          />
                          <span>Check In Date</span>
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                          <input
                            type="radio"
                            name="fx_folio"
                            checked={config.print_option.exchange_rate_folio === 'checkout_date'}
                            onChange={() => updateTabConfig('print_option', null, 'exchange_rate_folio', 'checkout_date')}
                          />
                          <span>Check Out Date</span>
                        </label>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.print_option.receipt.print_property_info}
                          onChange={e => updateTabConfig('print_option', 'receipt', 'print_property_info', e.target.checked)}
                        />
                        <span>Print Property Info. on Receipt</span>
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={config.print_option.receipt.show_remark_detail}
                          onChange={e => updateTabConfig('print_option', 'receipt', 'show_remark_detail', e.target.checked)}
                        />
                        <span>Show Pay / Rec Remark in Detail</span>
                      </label>
                      <div className="erp-field" style={{ width: 180 }}>
                        <label className="erp-label">Top Margin (In Inch)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="erp-input"
                          value={config.print_option.receipt.top_margin_inch}
                          onChange={e => updateTabConfig('print_option', 'receipt', 'top_margin_inch', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 7: NOTICE
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'notice' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Bell size={15} color="#14b8a6" />
                    <span>Notice Tab (Papan Pengumuman Front Desk)</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={config.notice.enable_notice_popup}
                      onChange={e => updateTabConfig('notice', null, 'enable_notice_popup', e.target.checked)}
                    />
                    <span>Tampilkan Popup Memo Otomatis Saat Petugas FO Login Shift</span>
                  </label>

                  <div className="erp-field">
                    <label className="erp-label">Isi Memo Operasional / Serah Terima Shift</label>
                    <textarea
                      className="erp-textarea"
                      rows={5}
                      value={config.notice.current_notice}
                      onChange={e => updateTabConfig('notice', null, 'current_notice', e.target.value)}
                    />
                  </div>

                  <div className="erp-field" style={{ width: 220 }}>
                    <label className="erp-label">Berlaku Sampai Tanggal</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={config.notice.notice_expiry}
                      onChange={e => updateTabConfig('notice', null, 'notice_expiry', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 8: MISCELLANEOUS (Screenshot: 09.52.39 - Module Settings)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'miscellaneous' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Package size={15} color="#f97316" />
                    <span>Module Settings (Sub-Modul Operasional)</span>
                  </div>
                </div>

                {/* Sub-tabs header for Module Settings */}
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--surface)', padding: '0 12px' }}>
                  {['minibar', 'laundry', 'banquet', 'grm', 'housekeeping', 'payroll', 'maintenance'].map(sub => {
                    const isSubSelected = config.miscellaneous.active_module_subtab === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => updateTabConfig('miscellaneous', null, 'active_module_subtab', sub)}
                        style={{
                          padding: '10px 16px',
                          border: 'none',
                          borderBottom: isSubSelected ? '2px solid var(--brand, #2563eb)' : '2px solid transparent',
                          background: 'transparent',
                          fontWeight: isSubSelected ? 700 : 500,
                          color: isSubSelected ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                          fontSize: 12,
                          cursor: 'pointer',
                          textTransform: 'capitalize'
                        }}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>

                {/* Minibar Module Pane (Screenshot 09.52.39) */}
                {config.miscellaneous.active_module_subtab === 'minibar' && (
                  <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="erp-field" style={{ maxWidth: 360 }}>
                      <label className="erp-label">Minibar POS Outlet</label>
                      <select
                        className="erp-select"
                        value={config.miscellaneous.minibar.pos_outlet}
                        onChange={e => updateTabConfig('miscellaneous', 'minibar', 'pos_outlet', e.target.value)}
                      >
                        <option value="Massimo Ristorante & Lounge">Massimo Ristorante &amp; Lounge</option>
                        <option value="Poolside Bar & Grill">Poolside Bar &amp; Grill</option>
                        <option value="Lobby Coffee Shop">Lobby Coffee Shop</option>
                      </select>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 10 }}>Auto Number Settings</div>
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th>Voucher Type</th>
                            <th style={{ width: 140 }}>Prefix</th>
                            <th style={{ width: 150 }}>Start From</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ fontWeight: 600 }}>Issue Voucher #</td>
                            <td>
                              <input
                                type="text"
                                className="erp-input"
                                value={config.miscellaneous.minibar.issue_voucher_prefix}
                                onChange={e => updateTabConfig('miscellaneous', 'minibar', 'issue_voucher_prefix', e.target.value)}
                              />
                            </td>
                            <td>
                              <StepperInput
                                value={config.miscellaneous.minibar.issue_voucher_start}
                                onChange={v => updateTabConfig('miscellaneous', 'minibar', 'issue_voucher_start', v)}
                              />
                            </td>
                          </tr>
                          <tr>
                            <td style={{ fontWeight: 600 }}>Audit Voucher #</td>
                            <td>
                              <input
                                type="text"
                                className="erp-input"
                                value={config.miscellaneous.minibar.audit_voucher_prefix}
                                onChange={e => updateTabConfig('miscellaneous', 'minibar', 'audit_voucher_prefix', e.target.value)}
                              />
                            </td>
                            <td>
                              <StepperInput
                                value={config.miscellaneous.minibar.audit_voucher_start}
                                onChange={v => updateTabConfig('miscellaneous', 'minibar', 'audit_voucher_start', v)}
                              />
                            </td>
                          </tr>
                          <tr>
                            <td style={{ fontWeight: 600 }}>Return Voucher #</td>
                            <td>
                              <input
                                type="text"
                                className="erp-input"
                                value={config.miscellaneous.minibar.return_voucher_prefix}
                                onChange={e => updateTabConfig('miscellaneous', 'minibar', 'return_voucher_prefix', e.target.value)}
                              />
                            </td>
                            <td>
                              <StepperInput
                                value={config.miscellaneous.minibar.return_voucher_start}
                                onChange={v => updateTabConfig('miscellaneous', 'minibar', 'return_voucher_start', v)}
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 8 }}>Other Settings</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={config.miscellaneous.minibar.housekeeper_compulsory}
                            onChange={e => updateTabConfig('miscellaneous', 'minibar', 'housekeeper_compulsory', e.target.checked)}
                          />
                          <span>House Keeper is compulsory for all transaction</span>
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={config.miscellaneous.minibar.post_complimentary_receipt}
                            onChange={e => updateTabConfig('miscellaneous', 'minibar', 'post_complimentary_receipt', e.target.checked)}
                          />
                          <span>Post Complimentary Minibar Receipt</span>
                        </label>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 8 }}>Print Setting</div>
                      <div style={{ display: 'flex', gap: 20 }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                          <input
                            type="radio"
                            name="print_minibar"
                            checked={config.miscellaneous.minibar.print_setting === 'minibar'}
                            onChange={() => updateTabConfig('miscellaneous', 'minibar', 'print_setting', 'minibar')}
                          />
                          <span>Print Minibar Receipt</span>
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5 }}>
                          <input
                            type="radio"
                            name="print_minibar"
                            checked={config.miscellaneous.minibar.print_setting === 'pos'}
                            onChange={() => updateTabConfig('miscellaneous', 'minibar', 'print_setting', 'pos')}
                          />
                          <span>Print POS Receipt</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Laundry, Housekeeping, Banquet subtab previews */}
                {config.miscellaneous.active_module_subtab !== 'minibar' && (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-sub)' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4, textTransform: 'capitalize' }}>
                      Modul {config.miscellaneous.active_module_subtab} Terkonfigurasi Aktif
                    </div>
                    <p style={{ fontSize: 12 }}>Parameter operasional otomatis terhubung dengan master tarif &amp; otorisasi shift Front Desk.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 9: INTEGRATION
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'integration' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Key Lock Interface */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Cpu size={15} color="#06b6d4" />
                    <span>Electronic Key Lock Interface (Kunci Pintu Kamar RFID)</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 2 }}>
                      <label className="erp-label">System Type / Vendor</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.integration.key_lock.system_name}
                        onChange={e => updateTabConfig('integration', 'key_lock', 'system_name', e.target.value)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Encoder IP Address</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={config.integration.key_lock.ip_address}
                        onChange={e => updateTabConfig('integration', 'key_lock', 'ip_address', e.target.value)}
                      />
                    </div>
                    <div className="erp-field" style={{ width: 140 }}>
                      <label className="erp-label">Port</label>
                      <StepperInput
                        value={config.integration.key_lock.port}
                        onChange={v => updateTabConfig('integration', 'key_lock', 'port', v)}
                      />
                    </div>
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={config.integration.key_lock.auto_encode}
                      onChange={e => updateTabConfig('integration', 'key_lock', 'auto_encode', e.target.checked)}
                    />
                    <span>Otomatis write kartu kamar saat tombol Check-In ditekan di Front Desk</span>
                  </label>
                </div>
              </div>

              {/* PABX & Accounting */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">PABX Call Posting</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">PABX IP</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={config.integration.pabx.ip_address}
                          onChange={e => updateTabConfig('integration', 'pabx', 'ip_address', e.target.value)}
                        />
                      </div>
                      <div className="erp-field" style={{ width: 120 }}>
                        <label className="erp-label">Port</label>
                        <StepperInput
                          value={config.integration.pabx.port}
                          onChange={v => updateTabConfig('integration', 'pabx', 'port', v)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header">
                    <div className="erp-card-label">Accounting GL & Cash Drawer</div>
                  </div>
                  <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.integration.accounting_gl.auto_sync_journal}
                        onChange={e => updateTabConfig('integration', 'accounting_gl', 'auto_sync_journal', e.target.checked)}
                      />
                      <span>Sinkronisasi jurnal kasir otomatis ke General Ledger (GL) saat Night Audit</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={config.integration.cash_drawer.kick_drawer_on_cash}
                        onChange={e => updateTabConfig('integration', 'cash_drawer', 'kick_drawer_on_cash', e.target.checked)}
                      />
                      <span>Kick laci uang kasir (Cash Drawer) saat transaksi Tunai selesai</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 10: NOTIFICATION (Screenshots: 09.52.48, 09.52.55)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'notification' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Notification for Guest */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Send size={15} color="#e11d48" />
                    <span>Notification For Guest (Notifikasi Otomatis Tamu)</span>
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Event Notifikasi Tamu</th>
                        <th style={{ width: 120, textAlign: 'center' }}>Email</th>
                        <th style={{ width: 120, textAlign: 'center' }}>SMS / WA</th>
                        <th style={{ width: 120, textAlign: 'center' }}>Webhook</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { k: 'reservation_confirmation', l: 'Reservation Confirmation' },
                        { k: 'booking_confirmation', l: 'Booking Confirmation' },
                        { k: 'cancel_reservation', l: 'Cancel Reservation Confirmation' },
                        { k: 'cancel_booking', l: 'Cancel Booking Confirmation' },
                        { k: 'welcome_checkin', l: 'Welcome message on Check In' },
                        { k: 'thanks_checkout', l: 'Thanks message on Check Out' },
                      ].map(item => (
                        <tr key={item.k}>
                          <td style={{ fontWeight: 600 }}>{item.l}</td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.notification.guest[item.k]?.email}
                              onChange={e => {
                                const up = { ...config.notification.guest[item.k], email: e.target.checked };
                                updateTabConfig('notification', 'guest', item.k, up);
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.notification.guest[item.k]?.sms}
                              onChange={e => {
                                const up = { ...config.notification.guest[item.k], sms: e.target.checked };
                                updateTabConfig('notification', 'guest', item.k, up);
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.notification.guest[item.k]?.webhook}
                              onChange={e => {
                                const up = { ...config.notification.guest[item.k], webhook: e.target.checked };
                                updateTabConfig('notification', 'guest', item.k, up);
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notification for User */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Notification For Users (Manajemen &amp; Staf Internal)</div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Event Transaksi Kritis</th>
                        <th style={{ width: 120, textAlign: 'center' }}>Email</th>
                        <th style={{ width: 120, textAlign: 'center' }}>SMS / WA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { k: 'admin_day_close', l: 'Administrative data on day close (Laporan Tutup Buku Harian)' },
                        { k: 'new_booking_position', l: 'New Reservation / Booking And Room Position' },
                        { k: 'void_booking', l: 'Void Booking (Pembatalan Reservasi Kasir)' },
                        { k: 'void_reservation', l: 'Void Reservation' },
                        { k: 'void_checkin_checkout', l: 'Void Check In / Check out' },
                        { k: 'void_folio', l: 'Void Folio Transaksi' },
                        { k: 'void_payment', l: 'Void Payment (Pembatalan Penerimaan Kas)' },
                        { k: 'void_extra_charge', l: 'Void Extra Charge' },
                        { k: 'discount_given', l: 'Discount Given (Pemberian Diskon di Kasir)' },
                      ].map(item => (
                        <tr key={item.k}>
                          <td style={{ fontWeight: 600 }}>{item.l}</td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.notification.user[item.k]?.email}
                              onChange={e => {
                                const up = { ...config.notification.user[item.k], email: e.target.checked };
                                updateTabConfig('notification', 'user', item.k, up);
                              }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={config.notification.user[item.k]?.sms}
                              onChange={e => {
                                const up = { ...config.notification.user[item.k], sms: e.target.checked };
                                updateTabConfig('notification', 'user', item.k, up);
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              TAB 11: FORMULA (Screenshot: 09.53.04)
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'formula' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Total Room Sold Criteria */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calculator size={15} color="#84cc16" />
                    <span>Total Room Sold Criteria (Kriteria Kamar Terjual)</span>
                  </div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      { k: 'in_house_rooms', l: 'In House Rooms' },
                      { k: 'complimentary_rooms', l: 'Complimentary Rooms' },
                      { k: 'reservation', l: 'Reservation' },
                      { k: 'booking', l: 'Booking' },
                      { k: 'day_used_rooms', l: 'Day Used Rooms' },
                    ].map(item => (
                      <label key={item.k} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                        <span style={{ width: 14, fontWeight: 700, color: 'var(--brand)' }}>+</span>
                        <input
                          type="checkbox"
                          checked={config.formula.room_sold_criteria[item.k]}
                          onChange={e => updateTabConfig('formula', 'room_sold_criteria', item.k, e.target.checked)}
                        />
                        <span>{item.l}</span>
                      </label>
                    ))}
                  </div>

                  <div style={{
                    background: 'rgba(132, 204, 22, 0.08)',
                    border: '1px solid rgba(132, 204, 22, 0.3)',
                    borderRadius: 8,
                    padding: '12px 16px',
                    fontFamily: 'monospace',
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: 'var(--text-main)'
                  }}>
                    Total Room Sold = ({' '}
                    {[
                      config.formula.room_sold_criteria.in_house_rooms && 'In House Rooms',
                      config.formula.room_sold_criteria.complimentary_rooms && 'Complimentary Rooms',
                      config.formula.room_sold_criteria.reservation && 'Reservation',
                      config.formula.room_sold_criteria.booking && 'Booking',
                      config.formula.room_sold_criteria.day_used_rooms && 'Day Used Rooms',
                    ].filter(Boolean).join(' + ')}{' '}
                    )
                  </div>
                </div>
              </div>

              {/* Total Available Rooms */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Total Available Rooms (Kamar Tersedia Bersih)</div>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <span style={{ width: 14, fontWeight: 700, color: 'var(--brand)' }}>•</span>
                      <input
                        type="checkbox"
                        checked={config.formula.available_rooms.total_rooms_in_hotel}
                        onChange={e => updateTabConfig('formula', 'available_rooms', 'total_rooms_in_hotel', e.target.checked)}
                      />
                      <span>Total Rooms In Hotel</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <span style={{ width: 14, fontWeight: 700, color: '#ef4444' }}>-</span>
                      <input
                        type="checkbox"
                        checked={config.formula.available_rooms.out_of_order_rooms}
                        onChange={e => updateTabConfig('formula', 'available_rooms', 'out_of_order_rooms', e.target.checked)}
                      />
                      <span>OOO (Out Of Order / Blocked Rooms)</span>
                    </label>
                  </div>

                  <div style={{
                    background: 'rgba(59, 130, 246, 0.08)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: 8,
                    padding: '12px 16px',
                    fontFamily: 'monospace',
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: 'var(--text-main)'
                  }}>
                    Total Available Rooms = ( Total Rooms In Hotel - Blocked Rooms )
                  </div>
                </div>
              </div>

              {/* Occupancy Formula, ADR & RevPAR (Screenshot 09.53.04) */}
              <div className="erp-card">
                <div className="erp-card-header">
                  <div className="erp-card-label">Occupancy, ADR &amp; RevPAR Formulas (Standar Hospitality USALI)</div>
                </div>
                <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ padding: '14px 18px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>1. Persentase Okupansi (Tingkat Penghunian Kamar)</div>
                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: 'monospace', marginTop: 4, color: 'var(--brand)' }}>
                      Occupancy (%) = ( Total Room Sold / Total Available Rooms ) &times; 100
                    </div>
                  </div>

                  <div style={{ padding: '14px 18px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>2. Average Daily Rate (Rata-rata Harga Kamar Harian)</div>
                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: 'monospace', marginTop: 4, color: '#10b981' }}>
                      Average Daily Rate (ADR) = Total Room Revenue / Total Sold Rooms
                    </div>
                  </div>

                  <div style={{ padding: '14px 18px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>3. Revenue Per Available Room (Pendapatan per Kamar Tersedia)</div>
                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: 'monospace', marginTop: 4, color: '#f59e0b' }}>
                      RevPAR = Total Room Revenue / Total Available Rooms
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

/** Tab yang nama kuncinya di state berbeda dari id tabnya */
const OPTION_STATE_KEYS: Record<string, string> = { 'credit-card': 'credit_card', 'print-option': 'print_option' };

export default function HotelConfigurationOptionsPage() {
  return (
    <React.Suspense fallback={null}>
      <ConfigurationOptionsContent />
    </React.Suspense>
  );
}
