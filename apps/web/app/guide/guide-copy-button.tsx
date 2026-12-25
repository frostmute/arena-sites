'use client';

import { useState } from 'react';

export function GuideCopyButton({
  value,
  label = 'Copy config',
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(area);
      }
    }
  }

  return (
    <button
      type="button"
      className="guide-copy-btn"
      onClick={handleCopy}
      aria-live="polite"
    >
      {copied ? 'Copied' : label}
    </button>
  );
}
