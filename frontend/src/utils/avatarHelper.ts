import { fileService } from '../services/fileService';
import {
  formatPortraitAvatar,
  getDefaultPortraitForUsername,
  isImageAvatarUrl,
  parsePortraitAvatar,
  PORTRAIT_PRESETS,
  type PortraitPreset,
} from './portraitAvatars';

/**
 * Utility helper to manage and map character avatars for SyncStream users.
 */

export interface AvatarItem {
  id: string;
  emoji: string;
  title: string;
}

export const maleAvatars: AvatarItem[] = PORTRAIT_PRESETS.filter((p) => p.category === 'male')
  .slice(0, 5)
  .map((p) => ({ id: p.id, emoji: formatPortraitAvatar(p.id, '#60A5FA'), title: p.title }));

export const femaleAvatars: AvatarItem[] = PORTRAIT_PRESETS.filter((p) => p.category === 'female')
  .slice(0, 5)
  .map((p) => ({ id: p.id, emoji: formatPortraitAvatar(p.id, '#A78BFA'), title: p.title }));

export const otherAvatars: AvatarItem[] = PORTRAIT_PRESETS.filter((p) => p.category === 'other')
  .slice(0, 5)
  .map((p) => ({ id: p.id, emoji: formatPortraitAvatar(p.id, '#34D399'), title: p.title }));

/**
 * Gets illustrated portrait avatars array for a specific gender category.
 */
export const getAvatarsForGender = (gender: string): AvatarItem[] => {
  const pool =
    gender === 'male' || gender === 'female' || gender === 'other'
      ? PORTRAIT_PRESETS.filter((p) => p.category === gender)
      : PORTRAIT_PRESETS;
  const accent = gender === 'male' ? '#60A5FA' : gender === 'female' ? '#A78BFA' : '#34D399';
  return pool.map((p) => ({
    id: p.id,
    emoji: formatPortraitAvatar(p.id, accent),
    title: p.title,
  }));
};

const detectGenderHint = (username: string): string => {
  const lower = username.toLowerCase();
  if (
    lower.includes('sarah') ||
    lower.includes('emily') ||
    lower.includes('lisa') ||
    lower.includes('anna') ||
    lower.includes('girl')
  ) {
    return 'female';
  }
  if (
    lower.includes('david') ||
    lower.includes('michael') ||
    lower.includes('alex') ||
    lower.includes('john') ||
    lower.includes('boy')
  ) {
    return 'male';
  }
  return 'all';
};

/**
 * Resolves the active avatar identifier (uploaded URL or portrait:<id>:<hex>) for a user.
 */
export const getAvatarForUser = (
  username: string,
  presenceUsers?: Record<string, any>
): string => {
  if (!username) {
    const def = getDefaultPortraitForUsername('SyncStream');
    return formatPortraitAvatar(def.preset.id, def.accentHex);
  }

  // 1. Live WebSocket presence avatar takes highest priority
  if (presenceUsers) {
    const presence = Object.values(presenceUsers).find((p: any) => p.username === username);
    if (presence?.avatar && (isImageAvatarUrl(presence.avatar) || parsePortraitAvatar(presence.avatar))) {
      return presence.avatar;
    }
  }

  // 2. Current authenticated user's persisted selection
  const storedUser = typeof localStorage !== 'undefined' ? localStorage.getItem('username') : null;
  if (storedUser && username === storedUser) {
    const customAvatar = localStorage.getItem('user-avatar');
    if (customAvatar && (isImageAvatarUrl(customAvatar) || parsePortraitAvatar(customAvatar))) {
      return customAvatar;
    }
    const userGender = localStorage.getItem('user-gender') || 'all';
    const def = getDefaultPortraitForUsername(username, userGender);
    return formatPortraitAvatar(def.preset.id, def.accentHex);
  }

  // 3. Deterministic illustrated portrait fallback for all other users
  const def = getDefaultPortraitForUsername(username, detectGenderHint(username));
  return formatPortraitAvatar(def.preset.id, def.accentHex);
};

export type ResolvedUserAvatar =
  | { kind: 'image'; src: string }
  | { kind: 'portrait'; preset: PortraitPreset; accentHex: string };

/**
 * Converts any explicit avatar string (or username fallback) into renderable image or SVG portrait props.
 */
export const resolveUserAvatar = (
  avatar: string | null | undefined,
  username: string,
  presenceUsers?: Record<string, any>
): ResolvedUserAvatar => {
  const candidate =
    avatar && (isImageAvatarUrl(avatar) || parsePortraitAvatar(avatar))
      ? avatar
      : getAvatarForUser(username, presenceUsers);

  if (isImageAvatarUrl(candidate)) {
    return { kind: 'image', src: fileService.resolveAvatarUrl(candidate) };
  }

  const parsed = parsePortraitAvatar(candidate);
  if (parsed) {
    return { kind: 'portrait', preset: parsed.preset, accentHex: parsed.accentHex };
  }

  const fallback = getDefaultPortraitForUsername(username, detectGenderHint(username));
  return { kind: 'portrait', preset: fallback.preset, accentHex: fallback.accentHex };
};
