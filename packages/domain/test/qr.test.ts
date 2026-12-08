import { describe, expect, it } from 'vitest';
import { qrSvgMarkup } from '../src/qr.js';

describe('qrSvgMarkup', () => {
  it('returns empty string for blank payload and valid SVG for IRN QR data', () => {
    expect(qrSvgMarkup('   ')).toBe('');
    const svg = qrSvgMarkup('eyJhbGciOiJSUzI1NiJ9.e30.sig');
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain('viewBox="-1 -1');
    expect(svg).toContain('<path d="M');
  });
});
