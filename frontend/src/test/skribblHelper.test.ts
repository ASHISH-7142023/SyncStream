import { describe, it, expect } from 'vitest';
import { DEFAULT_SKRIBBL_URL, extractSkribblUrl, normalizeSkribblUrl } from '../utils/skribblHelper';

describe('skribblHelper', () => {
  it('defaults empty input to official https://skribbl.io/', () => {
    expect(normalizeSkribblUrl('')).toBe(DEFAULT_SKRIBBL_URL);
    expect(normalizeSkribblUrl('   ')).toBe(DEFAULT_SKRIBBL_URL);
  });

  it('normalizes valid skribbl.io URLs including private room query params', () => {
    expect(normalizeSkribblUrl('skribbl.io/?AbC123')).toBe('https://skribbl.io/?AbC123');
    expect(normalizeSkribblUrl('https://www.skribbl.io/?room42')).toBe('https://www.skribbl.io/?room42');
  });

  it('rejects non-skribbl domains or insecure protocols', () => {
    expect(normalizeSkribblUrl('https://evil.example.com/?skribbl.io')).toBeNull();
    expect(normalizeSkribblUrl('http://skribbl.io/?abc')).toBeNull();
    expect(normalizeSkribblUrl('javascript:alert(1)')).toBeNull();
  });

  it('extracts skribbl.io invite URLs from chat message text', () => {
    expect(extractSkribblUrl('🎨 ashish started a Skribbl.io game! https://skribbl.io/?xyz789')).toBe(
      'https://skribbl.io/?xyz789'
    );
    expect(extractSkribblUrl('No game link here')).toBeNull();
  });
});
