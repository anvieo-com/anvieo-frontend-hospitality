'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { resolveProfileAvatar } from '@/lib/localAssets';

export default function ProfileImage({
  sources, fallback, alt = '', style,
}: {
  sources: readonly (string | null | undefined)[];
  fallback: ReactNode;
  alt?: string;
  style?: CSSProperties;
}) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const src = sources.map(resolveProfileAvatar).find(value => value && !failedSources.includes(value));

  if (!src) return <>{fallback}</>;

  // Stored images can be data URLs, uploads, or external profile URLs.
  return <img key={src} src={src} alt={alt} style={style}
    onError={() => setFailedSources(previous => [...previous, src])} />;
}
