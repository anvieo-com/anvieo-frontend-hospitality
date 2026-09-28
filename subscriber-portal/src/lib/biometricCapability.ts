/**
 * Deteksi kapabilitas biometrik untuk Stay View / Front Desk.
 *
 * Konteks penting:
 * - Template biometrik (sidik jari / wajah) adalah DATA PRIBIDI SENSITIF
 *   (UU PDP Indonesia, PP 71/2019; setara GDPR bila hotel beroperasi di EU).
 * - Versi lama aplikasi membuat token palsu lewat `Math.random()` lalu
 *   menyimpannya ke data tamu. Token itu indistinguishable dari template asli,
 *   sehingga nilai tersebut dapat tersimpan sebagai rekam biometrik yang tidak pernah ada.
 * - Modul ini memastikan:
 *   1. Kalau peramban mendukung WebAuthn → enrollment sungguhan (passkey),
 *      bukan token buatan.
 *   2. Kalau tidak → ditandai `demoToken: true` dan diberi watermark jelas,
 *      sehingga tidak pernah bisa dianggap rekam biometrik asli.
 */

export type BiometricMethod = 'fingerprint' | 'face';

export type BiometricAvailability =
  | 'available'      // WebAuthn siap dipakai
  | 'unavailable'    // tidak ada WebAuthn / tidak ada insecure context
  | 'unsupported';   // peramban tidak mengenal WebAuthn sama sekali

export interface BiometricStatus {
  method: BiometricMethod;
  availability: BiometricAvailability;
  /** ID registered credential bila peramban benar-benar mendukung WebAuthn */
  credentialId?: string;
  /** Token fallback — SELALU ditandai demo dan tidak boleh dipakai sebagai rekam biometrik */
  demoToken?: string;
  /** Alasan singkat untuk ditampilkan ke user */
  reason: string;
  /** Label siap tampil */
  label: string;
  checkedAt: string;
}

export interface BiometricResult {
  ok: boolean;
  status: BiometricStatus;
  error?: string;
}

const SUPPORTED_FALLBACKS: BiometricMethod[] = [];

function isSecureContextOk(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  // dev server lokal tetap aman untuk WebAuthn
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function hasWebAuthn(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof window.PublicKeyCredential !== 'undefined';
}

function availabilityFor(method: BiometricMethod): BiometricAvailability {
  if (typeof window === 'undefined') return 'unsupported';
  if (!hasWebAuthn()) return 'unsupported';
  if (!isSecureContextOk()) return 'unavailable';
  return 'available';
}

function labelFor(method: BiometricMethod, availability: BiometricAvailability): string {
  const name = method === 'fingerprint' ? 'Sidik Jari' : 'Wajah';
  if (availability === 'available') return `${name} — WebAuthn`;
  if (availability === 'unavailable') return `${name} — butuh HTTPS / secure context`;
  return `${name} — tidak didukung peramban ini`;
}

function reasonFor(method: BiometricMethod, availability: BiometricAvailability): string {
  const name = method === 'fingerprint' ? 'sidik jari' : 'wajah';
  switch (availability) {
    case 'available':
      return `Peramban mendukung WebAuthn. Enrollment ${name} performed oleh peramban dan perangkat, bukan oleh Anvieo.`;
    case 'unavailable':
      return `WebAuthn tersedia tetapi halaman tidak berjalan pada secure context (HTTPS atau localhost). Enrollment ${name} dinonaktifkan.`;
    default:
      return `Peramban ini tidak mendukung WebAuthn, sehingga enrollment ${name} hardware tidak dapat dilakukan.`;
  }
}

/**
 * Adapter untuk plug-in vendor scanner.
 *
 * Integrasi perangkat USB signature pad atau scanner sidik jari proprietari
 * biasanya mengekspos API global (mis. `window.HotelBiometricScanner`).
 * Daftarkan di sini agar modul otomatis mendeteksinya tanpa mengubah kode UI.
 */
type VendorScanner = {
  capture: (method: BiometricMethod) => Promise<{ templateId: string; matched?: boolean }>;
  isPresent?: () => boolean;
};

declare global {
  interface Window {
    HotelBiometricScanner?: VendorScanner;
  }
}

export function getVendorScanner(): VendorScanner | null {
  if (typeof window === 'undefined') return null;
  return window.HotelBiometricScanner ?? null;
}

function buildDemoToken(method: BiometricMethod): string {
  const prefix = method === 'fingerprint' ? 'FP-DEMO' : 'FT-DEMO';
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${rand}-${stamp}`;
}

const base64UrlToBuffer = (b64url: string): ArrayBuffer => {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  const bin = atob(withPadding);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
};

const bufferToBase64Url = (buf: ArrayBuffer): string => {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/**
 * Enrollment biometrik.
 *
 * Alur:
 * 1. Bila plug-in vendor terdaftar → dipakai langsung (jalur produksi hotel).
 * 2. Bila WebAuthn tersedia → enrollment passkey sungguhan; credentialId asli.
 * 3. Selain itu → token fallback **berlabel demo**, tidak pernah diklaim sebagai rekam biometrik.
 */
export async function enrollBiometric(
  method: BiometricMethod,
  options: { guestName: string; guestEmail?: string; hotelCode?: string }
): Promise<BiometricResult> {
  const checkedAt = new Date().toISOString();
  const availability = availabilityFor(method);
  const base = {
    method,
    availability,
    reason: reasonFor(method, availability),
    label: labelFor(method, availability),
    checkedAt,
  };

  // 1. Vendor scanner
  const vendor = getVendorScanner();
  if (vendor) {
    try {
      const out = await vendor.capture(method);
      return {
        ok: true,
        status: {
          ...base,
          availability: 'available',
          credentialId: out.templateId,
          label: `${labelFor(method, 'available')} (scanner device)`,
          reason: 'Enrollment dilakukan oleh perangkat pemindai yang terdaftar.',
        },
      };
    } catch (e: any) {
      return {
        ok: false,
        status: { ...base, availability: 'available', reason: e?.message || 'Gagal menghubungi perangkat pemindai.' },
        error: e?.message || 'Gagal menghubungi perangkat pemindai.',
      };
    }
  }

  // 2. WebAuthn
  if (availability === 'available') {
    try {
      const userId = crypto.getRandomValues(new Uint8Array(16));
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: options.hotelCode || 'Anvieo ERP Hotel' },
          user: {
            id: userId,
            name: options.guestEmail || options.guestName,
            displayName: options.guestName,
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },  // ES256
            { type: 'public-key', alg: -257 }, // RS256
          ],
          authenticatorSelection: {
            residentKey: 'preferred',
            userVerification: method === 'fingerprint' ? 'required' : 'preferred',
          },
          // Timeout 60 detik
          timeout: 60000,
          attestation: 'none',
        },
      });
      if (!cred) {
        return { ok: false, status: { ...base }, error: 'Perangkat tidak mengembalikan kredensial.' };
      }
      const id = (cred as PublicKeyCredential).id;
      return {
        ok: true,
        status: {
          ...base,
          availability: 'available',
          credentialId: id ? bufferToBase64Url(base64UrlToBuffer(id)) : undefined,
          label: `${labelFor(method, 'available')} (passkey enrolled)`,
        },
      };
    } catch (e: any) {
      return {
        ok: false,
        status: { ...base },
        error: e?.message || 'Enrollment WebAuthn gagal atau dibatalkan pengguna.',
      };
    }
  }

  // 3. Fallback demo — diberi watermark eksplisit
  return {
    ok: true,
    status: {
      ...base,
      availability: 'unavailable',
      demoToken: buildDemoToken(method),
      label: `${labelFor(method, availability)} — MODE DEMO`,
      reason: `${reasonFor(method, availability)} Nilai yang disimpan adalah placeholder demo, BUKAN rekam biometrik dan tidak boleh dipakai untuk identifikasi.`,
    },
  };
}

/** Status awal untuk ditampilkan di UI tanpa langsung menjalankan enrollment. */
export function probeBiometric(method: BiometricMethod): BiometricStatus {
  const availability = availabilityFor(method);
  const hasVendor = Boolean(getVendorScanner());
  return {
    method,
    availability,
    reason: hasVendor
      ? 'Perangkat pemindai hotel terdaftar. Enrollment akan dilakukan oleh perangkat.'
      : reasonFor(method, availability),
    label: hasVendor
      ? `${labelFor(method, 'available')} (scanner device)`
      : labelFor(method, availability),
    checkedAt: new Date().toISOString(),
  };
}

/** Helper untuk UI: apakah nilai yang tersimpan adalah placeholder demo? */
export function isDemoBiometricValue(value?: string | null): boolean {
  if (!value) return false;
  return value.startsWith('FP-DEMO') || value.startsWith('FT-DEMO');
}

export const BIOMETRIC_FALLBACKS = SUPPORTED_FALLBACKS;
