import { cookieHelper } from './cookieHelper';

/** Unduh berkas biner (PDF, Excel) lewat proxy; penolakan server dilempar sebagai pesan yang bisa ditampilkan. */
export async function downloadFile(endpoint: string, body?: unknown): Promise<void> {
  const res = await fetch(`/api/proxy${endpoint}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cookieHelper.get('auth_token')}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(typeof error?.detail === 'string' ? error.detail : 'Gagal mengunduh berkas');
  }
  const name = /filename="?([^";]+)"?/.exec(res.headers.get('content-disposition') || '')?.[1] || 'unduhan';
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
