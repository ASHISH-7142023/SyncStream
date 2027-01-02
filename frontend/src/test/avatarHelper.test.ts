import { describe, it, expect } from 'vitest';
import { getAvatarForUser, resolveUserAvatar } from '../utils/avatarHelper';
import {
  AVATAR_ACCENT_COLORS,
  PORTRAIT_PRESETS,
  formatPortraitAvatar,
  parsePortraitAvatar,
} from '../utils/portraitAvatars';

describe('avatarHelper & portraitAvatars', () => {
  it('exposes 50 unique comic portrait presets and 10 accent colors', () => {
    expect(PORTRAIT_PRESETS.length).toBe(50);
    expect(AVATAR_ACCENT_COLORS.length).toBe(10);
    const ids = new Set(PORTRAIT_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(50);
  });

  it('returns a valid portrait:<id>:<hex> avatar for a user', () => {
    const presenceUsers = {
      user123: {
        username: 'testuser',
        status: 'ONLINE',
      },
    };

    const result = getAvatarForUser('testuser', presenceUsers);
    const parsed = parsePortraitAvatar(result);
    expect(parsed).not.toBeNull();
    expect(PORTRAIT_PRESETS.some((p) => p.id === parsed?.preset.id)).toBe(true);
  });

  it('resolves explicit portrait selection, uploaded image URLs, and legacy fallbacks', () => {
    const explicit = formatPortraitAvatar(PORTRAIT_PRESETS[3].id, '#34D399');
    const resolvedPortrait = resolveUserAvatar(explicit, 'alex');
    expect(resolvedPortrait.kind).toBe('portrait');
    if (resolvedPortrait.kind === 'portrait') {
      expect(resolvedPortrait.preset.id).toBe(PORTRAIT_PRESETS[3].id);
      expect(resolvedPortrait.accentHex).toBe('#34D399');
    }

    const resolvedImg = resolveUserAvatar('/api/files/abc123', 'alex');
    expect(resolvedImg.kind).toBe('image');

    const resolvedLegacyEmoji = resolveUserAvatar('🐻', 'ashish');
    expect(resolvedLegacyEmoji.kind).toBe('portrait');
  });

  it('safely hashes arbitrary usernames with unsigned indices without undefined lookup', () => {
    const sampleNames = [
      '',
      'a',
      'ashish_showcase',
      'livetester_dec31',
      'demo_user_7390',
      'very_long_username_with_many_characters_0123456789_abcdef',
      'polyglot_user_你好_🚀',
    ];
    for (const name of sampleNames) {
      const resolved = resolveUserAvatar(undefined, name);
      expect(resolved.kind).toBe('portrait');
      if (resolved.kind === 'portrait') {
        expect(resolved.preset).toBeDefined();
        expect(resolved.accentHex).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });
});
