export const DEFAULT_SKRIBBL_URL = 'https://skribbl.io/';

/**
 * Validates and normalizes a user-supplied or message-embedded Skribbl URL.
 * Only permits HTTPS URLs pointing to skribbl.io or www.skribbl.io.
 */
export function normalizeSkribblUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return DEFAULT_SKRIBBL_URL;

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (host !== 'skribbl.io' && host !== 'www.skribbl.io') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extracts the first valid https://skribbl.io URL from a chat message body, if present.
 */
export function extractSkribblUrl(content?: string): string | null {
  if (!content) return null;
  const match = content.match(/https?:\/\/(?:www\.)?skribbl\.io(?:\/[^\s)>\]]*)?/i);
  if (!match) return null;
  return normalizeSkribblUrl(match[0]);
}
