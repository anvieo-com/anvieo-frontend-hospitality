'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

const CHECK_INTERVAL = 30_000;
const TIMEOUT = 8_000;

export function useBackendHealth() {
  const [online, setOnline] = useState(true);
  const failsRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const check = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT);

      const res = await fetch('/api/proxy/auth/refresh', {
        method: 'POST',
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timeout);

      // Any response (even 401/403) means backend is alive
      if (res.status < 500) {
        failsRef.current = 0;
        setOnline(true);
      } else {
        failsRef.current += 1;
        if (failsRef.current >= 3) setOnline(false);
      }
    } catch {
      failsRef.current += 1;
      if (failsRef.current >= 3) setOnline(false);
    }
  }, []);

  useEffect(() => {
    check();
    timerRef.current = setInterval(check, CHECK_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [check]);

  return online;
}
