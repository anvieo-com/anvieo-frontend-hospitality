'use client';

import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 120px)',
        padding: '24px',
        textAlign: 'center',
        background: 'transparent',
        color: 'var(--text-main)',
        fontFamily: 'var(--font-inter), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <h1
          style={{
            fontSize: '24px',
            fontWeight: 700,
            lineHeight: '49px',
            margin: 0,
            paddingRight: '20px',
            borderRight: '1px solid var(--border)',
            color: 'var(--text-main)',
          }}
        >
          404
        </h1>

        <div style={{ textAlign: 'left' }}>
          <p
            style={{
              fontSize: '14px',
              fontWeight: 500,
              lineHeight: '49px',
              margin: 0,
              color: 'var(--text-main)',
            }}
          >
            This page could not be found.
          </p>
        </div>
      </div>
    </div>
  );
}
