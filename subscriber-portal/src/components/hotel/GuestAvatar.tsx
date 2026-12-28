'use client';

import { useState } from 'react';
import { resolveProfileAvatar } from '@/lib/localAssets';

export default function GuestAvatar({ photoUrl, name, initials }: {
  photoUrl?: string | null;
  name: string;
  initials: string;
}) {
  const src = resolveProfileAvatar(photoUrl);
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (src && failedSource !== src) {
    return (
      <img
        key={src}
        src={src}
        alt={name}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        onError={() => setFailedSource(src)}
      />
    );
  }

  return (
    <div
      className="guest-fallback-avatar dark-keep-bg"
      aria-hidden="true"
      style={{
        width: '100%', height: '100%', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg, #0284c7, #1d4ed8)',
        color: '#ffffff', fontSize: 18, fontWeight: 800,
      }}
    >
      {initials}
    </div>
  );
}
