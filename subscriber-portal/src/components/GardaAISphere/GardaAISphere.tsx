'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';

interface GardaAISphereProps {
  size?: number;
  enableCursorFollow?: boolean;
  enableFloating?: boolean;
  enableHoverSmile?: boolean;
  showOnlineDot?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  title?: string;
}

export default function GardaAISphere({
  size = 76,
  enableCursorFollow = true,
  enableFloating = true,
  enableHoverSmile = true,
  showOnlineDot = false,
  className,
  style,
  onClick,
  title,
}: GardaAISphereProps) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const sphereBodyRef = useRef<HTMLDivElement>(null);
  const leftEyeRef = useRef<HTMLDivElement>(null);
  const rightEyeRef = useRef<HTMLDivElement>(null);
  const animationsRef = useRef<Animation[]>([]);
  const blinkIntervalRef = useRef<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const eyeW = Math.max(4, Math.round(size * 0.13));
  const eyeH = Math.max(6, Math.round(size * 0.24));
  const eyeRadius = Math.max(2, Math.round(size * 0.05));
  const eyeGap = Math.max(2, Math.round(size * 0.08));

  const cancelAllAnimations = useCallback(() => {
    animationsRef.current.forEach(a => { try { a.cancel(); } catch {} });
    animationsRef.current = [];
    if (blinkIntervalRef.current !== null) {
      clearInterval(blinkIntervalRef.current);
      blinkIntervalRef.current = null;
    }
  }, []);

  const scheduleBlink = useCallback(() => {
    if (blinkIntervalRef.current !== null) clearInterval(blinkIntervalRef.current);
    const doBlink = () => {
      [leftEyeRef.current, rightEyeRef.current].forEach(eye => {
        if (!eye) return;
        try {
          const anim = eye.animate([
            { height: `${eyeH}px` },
            { height: '2px', offset: 0.4 },
            { height: `${eyeH}px` },
          ], { duration: 220, easing: 'ease-in-out' });
          animationsRef.current.push(anim);
        } catch {}
      });
    };
    blinkIntervalRef.current = window.setInterval(doBlink, 5000 + Math.random() * 8000);
  }, [eyeH]);

  // Internet online/offline detection only
  useEffect(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
    }
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  useEffect(() => {
    const widget = widgetRef.current;
    const sphere = sphereBodyRef.current;
    if (!widget || !sphere) return;

    if (enableFloating) {
      try {
        const anim = widget.animate([
          { transform: 'translateY(0px)' },
          { transform: 'translateY(-10px)' },
          { transform: 'translateY(0px)' },
        ], { duration: 2800, iterations: Infinity, easing: 'ease-in-out' });
        animationsRef.current.push(anim);
      } catch {}
    }

    try {
      const anim = sphere.animate([
        { boxShadow: '0 0 30px rgba(109,40,217,0.3)' },
        { boxShadow: '0 0 60px rgba(109,40,217,0.5)' },
        { boxShadow: '0 0 30px rgba(109,40,217,0.3)' },
      ], { duration: 2500, iterations: Infinity, easing: 'ease-in-out' });
      animationsRef.current.push(anim);
    } catch {}

    scheduleBlink();

    const handleMouseMove = (e: MouseEvent) => {
      if (!enableCursorFollow) return;
      const rect = sphere.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxOffset = size * 0.1;
      const strength = Math.min(1, dist / 300);
      const angle = Math.atan2(dy, dx);
      const ox = Math.cos(angle) * maxOffset * strength;
      const oy = Math.sin(angle) * maxOffset * strength;
      [leftEyeRef.current, rightEyeRef.current].forEach(eye => {
        if (!eye) return;
        eye.style.transition = 'transform 0.08s ease-out';
        eye.style.transform = `translate(${ox}px, ${oy}px)`;
      });
    };

    const handleMouseEnter = () => {
      if (!enableHoverSmile) return;
      [leftEyeRef.current, rightEyeRef.current].forEach(eye => {
        if (!eye) return;
        eye.style.transition = 'all 0.2s ease';
        eye.style.borderRadius = '50% 50% 4px 4px';
        eye.style.height = `${Math.round(eyeH * 0.67)}px`;
      });
    };

    const handleMouseLeave = () => {
      if (!enableHoverSmile) return;
      [leftEyeRef.current, rightEyeRef.current].forEach(eye => {
        if (!eye) return;
        eye.style.transition = 'all 0.2s ease';
        eye.style.borderRadius = `${eyeRadius}px`;
        eye.style.height = `${eyeH}px`;
      });
    };

    if (enableCursorFollow) window.addEventListener('mousemove', handleMouseMove);
    if (enableHoverSmile) {
      widget.addEventListener('mouseenter', handleMouseEnter);
      widget.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      cancelAllAnimations();
      if (enableCursorFollow) window.removeEventListener('mousemove', handleMouseMove);
      if (enableHoverSmile) {
        widget.removeEventListener('mouseenter', handleMouseEnter);
        widget.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, [size, enableCursorFollow, enableFloating, enableHoverSmile, eyeH, eyeRadius, scheduleBlink, cancelAllAnimations]);

  const gradientMain = isOffline
    ? 'linear-gradient(135deg, #ef4444 0%, #b91c1c 35%, #991b1b 55%, #7f1d1d 100%)'
    : 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 35%, #4c1d95 55%, #1e3a5f 100%)';
  const gradientLayer1 = isOffline
    ? 'linear-gradient(135deg, #dc2626 0%, #991b1b 50%, #7f1d1d 100%)'
    : 'linear-gradient(135deg, #6d28d9 0%, #4c1d95 50%, #1e3a5f 100%)';
  const gradientLayer2 = isOffline
    ? 'linear-gradient(225deg, #f87171 0%, #991b1b 40%, #7f1d1d 100%)'
    : 'linear-gradient(225deg, #7c3aed 0%, #4c1d95 40%, #1e3a5f 100%)';
  const glowColor = isOffline ? 'rgba(239,68,68,' : 'rgba(109,40,217,';

  return (
    <div
      ref={widgetRef}
      className={className}
      data-keep-color
      onClick={onClick}
      title={title}
      style={{
        position: 'relative',
        width: size,
        height: size,
        cursor: onClick ? 'pointer' : 'default',
        flexShrink: 0,
        ...style,
      }}
    >
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%', borderRadius: '50%',
        background: `radial-gradient(circle, ${glowColor}0.3) 0%, ${glowColor}0.15) 50%, transparent 70%)`,
        filter: 'blur(12px)', animation: 'ai-glow-ring 3s infinite', pointerEvents: 'none',
      }} />

      <div className="ai-blob-morph-reverse" style={{
        position: 'absolute', width: '118%', height: '118%', top: '-9%', left: '-9%',
        borderRadius: '50%', background: gradientLayer2, opacity: 0.25, filter: 'blur(4px)', pointerEvents: 'none',
      }} />

      <div className="ai-blob-morph-2" style={{
        position: 'absolute', width: '110%', height: '110%', top: '-5%', left: '-5%',
        borderRadius: '50%', background: gradientLayer1, opacity: 0.5, filter: 'blur(2px)', pointerEvents: 'none',
      }} />

      <div ref={sphereBodyRef} className="ai-blob-morph" style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%',
        borderRadius: '50%', background: gradientMain, overflow: 'hidden', transition: 'background 0.6s ease',
      }} />

      {/* Eyes — always white */}
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: eyeGap,
        pointerEvents: 'none', zIndex: 2,
      }}>
        {isOffline ? (
          <>
            <div style={{ position: 'relative', width: eyeH * 1.4, height: eyeH * 1.4 }}>
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: eyeH * 1.3, height: 3.5, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%) rotate(45deg)', borderRadius: 2 }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: eyeH * 1.3, height: 3.5, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%) rotate(-45deg)', borderRadius: 2 }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: 4, height: 4, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%)', borderRadius: '50%' }} />
            </div>
            <div style={{ position: 'relative', width: eyeH * 1.4, height: eyeH * 1.4 }}>
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: eyeH * 1.3, height: 3.5, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%) rotate(45deg)', borderRadius: 2 }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: eyeH * 1.3, height: 3.5, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%) rotate(-45deg)', borderRadius: 2 }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: 4, height: 4, backgroundColor: '#ffffff', transform: 'translate(-50%, -50%)', borderRadius: '50%' }} />
            </div>
          </>
        ) : (
          <>
            <div ref={leftEyeRef} style={{ width: eyeW, height: eyeH, backgroundColor: '#ffffff', borderRadius: `${eyeRadius}px` }} />
            <div ref={rightEyeRef} style={{ width: eyeW, height: eyeH, backgroundColor: '#ffffff', borderRadius: `${eyeRadius}px` }} />
          </>
        )}
      </div>

      {showOnlineDot && (
        <div style={{
          position: 'absolute', bottom: 0, right: 0,
          width: Math.max(6, Math.round(size * 0.28)), height: Math.max(6, Math.round(size * 0.28)),
          borderRadius: '50%', backgroundColor: isOffline ? '#ef4444' : '#22c55e',
          border: '2px solid #0f172a', zIndex: 3, transition: 'background-color 0.3s ease',
        }} />
      )}

      <style jsx global>{`
        @keyframes ai-glow-ring { 0%, 100% { opacity: 0.5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.15); } }
        @keyframes ai-blob-morph { 0% { border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%; } 25% { border-radius: 42% 58% 62% 38% / 50% 40% 60% 50%; } 50% { border-radius: 58% 42% 42% 58% / 62% 50% 50% 38%; } 75% { border-radius: 40% 60% 52% 48% / 45% 58% 42% 55%; } 100% { border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%; } }
        @keyframes ai-blob-morph-2 { 0% { border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%; } 20% { border-radius: 55% 45% 48% 52% / 42% 58% 45% 55%; } 45% { border-radius: 44% 56% 58% 42% / 55% 42% 58% 48%; } 70% { border-radius: 52% 48% 42% 58% / 48% 55% 45% 52%; } 100% { border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%; } }
        .ai-blob-morph { animation: ai-blob-morph 4s infinite; }
        .ai-blob-morph-2 { animation: ai-blob-morph-2 3.5s infinite; }
        .ai-blob-morph-reverse { animation: ai-blob-morph 5s infinite reverse; }
      `}</style>
    </div>
  );
}
