import { describe, expect, it } from 'vitest';
import { mfaQrSource } from '@/lib/mfa-qr';

describe('MFA QR image decoding', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#000" d="M0 0h1v1z"/></svg>';
  it.each([svg, `data:image/svg+xml;utf-8,${svg}`, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`])('decodes raw and Supabase-prefixed SVG as one document', value => {
    const source = mfaQrSource(value);
    expect(decodeURIComponent(source.slice(source.indexOf(',') + 1))).toBe(svg);
  });
  it('refuses external images and non-SVG data', () => {
    expect(mfaQrSource('https://external.invalid/qr.png')).toBe('');
    expect(mfaQrSource('data:text/html,<script>alert(1)</script>')).toBe('');
  });
});
