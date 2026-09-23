/**
 * Anvieo Portal — Shared Style Constants
 *
 * Import in any page:
 *   import { STATUS_COLORS, fmt, badgeStyle, ... } from '@/lib/styles';
 *
 * These constants ensure consistent styling across all pages
 * and proper dark mode behavior.
 */

// ══════════════════════════════════════════════════════════════
// NUMBER FORMATTING
// ══════════════════════════════════════════════════════════════

export const fmt = (n: number | string): string =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n || 0));

export const fmtCurrency = (n: number | string): string =>
  `Rp ${fmt(n)}`;

export const fmtPct = (v?: number, total?: number): string => {
  if (!total || total === 0) return '0%';
  return ((v || 0) / total * 100).toFixed(1) + '%';
};

export const fmtDate = (d: string | Date): string =>
  new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

export const fmtDateTime = (d: string | Date): string =>
  new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// ══════════════════════════════════════════════════════════════
// STATUS BADGE STYLES
// ══════════════════════════════════════════════════════════════

export interface BadgeStyle {
  bg: string;
  color: string;
  label: string;
}

export const BADGE_STYLE: React.CSSProperties = {
  padding: '2px 8px',
  borderRadius: 10,
  fontSize: 10,
  fontWeight: 700,
  display: 'inline-block',
};

export const badgeStyle = (bg: string, color: string): React.CSSProperties => ({
  ...BADGE_STYLE,
  background: bg,
  color,
});

// Common status badges
export const STATUS_DRAFT: BadgeStyle = { bg: '#f3f4f6', color: '#374151', label: 'Draft' };
export const STATUS_ACTIVE: BadgeStyle = { bg: '#d1fae5', color: '#059669', label: 'Aktif' };
export const STATUS_INACTIVE: BadgeStyle = { bg: '#fee2e2', color: '#dc2626', label: 'Nonaktif' };
export const STATUS_POSTED: BadgeStyle = { bg: '#d1fae5', color: '#059669', label: 'Posted' };
export const STATUS_VOIDED: BadgeStyle = { bg: '#fee2e2', color: '#dc2626', label: 'Voided' };
export const STATUS_APPROVED: BadgeStyle = { bg: '#dbeafe', color: '#2563eb', label: 'Approved' };
export const STATUS_PENDING: BadgeStyle = { bg: '#fef3c7', color: '#d97706', label: 'Pending' };
export const STATUS_PAID: BadgeStyle = { bg: '#d1fae5', color: '#059669', label: 'Lunas' };
export const STATUS_PARTIAL: BadgeStyle = { bg: '#fef3c7', color: '#d97706', label: 'Sebagian' };
export const STATUS_OPEN: BadgeStyle = { bg: '#dbeafe', color: '#2563eb', label: 'Open' };
export const STATUS_CLOSED: BadgeStyle = { bg: '#fef3c7', color: '#d97706', label: 'Closed' };
export const STATUS_ARCHIVED: BadgeStyle = { bg: '#e0e7ff', color: '#4f46e5', label: 'Archived' };

// ══════════════════════════════════════════════════════════════
// COMMON COLOR PALETTES
// ══════════════════════════════════════════════════════════════

export const COLORS = {
  // Brand
  brand: '#2563eb',
  brandHover: '#1d4ed8',
  brandLight: '#eff6ff',

  // Status
  success: '#22c55e',
  successLight: '#f0fdf4',
  danger: '#ef4444',
  dangerLight: '#fef2f2',
  warning: '#f59e0b',
  warningLight: '#fffbeb',

  // Text (light mode)
  textMain: '#0f172a',
  textSub: '#475569',
  textFaint: '#94a3b8',

  // Backgrounds (light mode)
  bg: '#f8fafc',
  surface: '#ffffff',
  surfaceHover: '#f1f5f9',
  border: '#e2e8f0',

  // Dark mode
  darkBg: '#000000',
  darkSurface: '#0a0a0a',
  darkSurfaceHover: '#171717',
  darkBorder: '#262626',
  darkText: '#ffffff',
  darkTextSub: '#d4d4d4',
  darkTextFaint: '#a3a3a3',
} as const;

// ══════════════════════════════════════════════════════════════
// COMMON ICON BACKGROUND COLORS
// (These become dark in dark mode automatically)
// ══════════════════════════════════════════════════════════════

export const ICON_BG = {
  blue: '#eff6ff',
  green: '#f0fdf4',
  red: '#fef2f2',
  purple: '#faf5ff',
  orange: '#fff7ed',
  yellow: '#fef9c3',
  pink: '#fce7f3',
  indigo: '#f5f3ff',
  cyan: '#ecfeff',
  teal: '#f0fdfa',
} as const;

// ══════════════════════════════════════════════════════════════
// COMMON TYPE COLOR MAPS
// ══════════════════════════════════════════════════════════════

export const ACCOUNT_TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  asset: { bg: '#dbeafe', color: '#2563eb' },
  liability: { bg: '#fef3c7', color: '#d97706' },
  equity: { bg: '#d1fae5', color: '#059669' },
  revenue: { bg: '#ede9fe', color: '#7c3aed' },
  expense: { bg: '#fee2e2', color: '#dc2626' },
  cogs: { bg: '#fce7f3', color: '#db2777' },
};

export const MOVEMENT_TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  purchase_receipt: { bg: '#d1fae5', color: '#059669' },
  sales_delivery: { bg: '#fee2e2', color: '#dc2626' },
  adjustment_increase: { bg: '#dbeafe', color: '#2563eb' },
  adjustment_decrease: { bg: '#fef3c7', color: '#d97706' },
  transfer_in: { bg: '#ede9fe', color: '#7c3aed' },
  transfer_out: { bg: '#fce7f3', color: '#db2777' },
  return_from_customer: { bg: '#ecfeff', color: '#0891b2' },
  return_to_vendor: { bg: '#f0fdfa', color: '#0d9488' },
  write_off: { bg: '#fee2e2', color: '#991b1b' },
};

// ══════════════════════════════════════════════════════════════
// TOAST HELPER
// ══════════════════════════════════════════════════════════════

export const TOAST_STYLE: React.CSSProperties = {
  position: 'fixed',
  top: 20,
  right: 20,
  zIndex: 9999,
};

// ══════════════════════════════════════════════════════════════
// PAGINATION DEFAULTS
// ══════════════════════════════════════════════════════════════

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// ══════════════════════════════════════════════════════════════
// DRAWER WIDTHS
// ══════════════════════════════════════════════════════════════

export const DRAWER_NARROW = 480;
export const DRAWER_DEFAULT = 640;
export const DRAWER_WIDE = 800;
export const DRAWER_FULL = 960;
