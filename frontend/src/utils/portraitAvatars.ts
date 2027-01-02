export interface AccentColorOption {
  id: string;
  label: string;
  hex: string;
}

export const AVATAR_ACCENT_COLORS: AccentColorOption[] = [
  { id: 'sky', label: 'Sky Blue', hex: '#60A5FA' },
  { id: 'coral', label: 'Coral Red', hex: '#F87171' },
  { id: 'mint', label: 'Mint Green', hex: '#34D399' },
  { id: 'amber', label: 'Warm Gold', hex: '#FBBF24' },
  { id: 'violet', label: 'Soft Violet', hex: '#A78BFA' },
  { id: 'orange', label: 'Tangerine', hex: '#FB923C' },
  { id: 'rose', label: 'Crimson Rose', hex: '#F43F5E' },
  { id: 'indigo', label: 'Periwinkle', hex: '#818CF8' },
  { id: 'cyan', label: 'Electric Cyan', hex: '#22D3EE' },
  { id: 'lime', label: 'Spring Lime', hex: '#A3E635' },
];

export type HairStyle =
  | 'spiky'
  | 'bob'
  | 'curlyPuff'
  | 'highPonytail'
  | 'spaceBuns'
  | 'longWavy'
  | 'buzzSprout'
  | 'sweptFringe'
  | 'topKnot'
  | 'beanie'
  | 'shag'
  | 'neatPart'
  | 'twinBuns'
  | 'afroCrown';

export type EyeStyle =
  | 'cheerful'
  | 'wink'
  | 'chill'
  | 'happyArc'
  | 'wide'
  | 'roundGlasses'
  | 'squareGlasses'
  | 'shades'
  | 'determined'
  | 'sideGlance';

export type MouthStyle =
  | 'warmSmile'
  | 'bigGrin'
  | 'smirk'
  | 'tinyO'
  | 'catSmile'
  | 'deadpan'
  | 'beardSmile'
  | 'goateeGrin';

export type DetailStyle = 'none' | 'freckles' | 'blush' | 'bandaid' | 'starClip' | 'headphones';

export type CollarStyle = 'crew' | 'hoodie' | 'turtleneck';

export interface PortraitPreset {
  id: string;
  title: string;
  category: 'male' | 'female' | 'other';
  hair: HairStyle;
  eyes: EyeStyle;
  mouth: MouthStyle;
  detail: DetailStyle;
  collar: CollarStyle;
}

/**
 * 50 curated original comic-ink portrait presets spanning varied hairstyles,
 * expressions, glasses, headwear, and facial hair styles.
 */
export const PORTRAIT_PRESETS: PortraitPreset[] = [
  { id: 'eager-fox', title: 'Eager Fox', category: 'male', hair: 'sweptFringe', eyes: 'roundGlasses', mouth: 'beardSmile', detail: 'none', collar: 'crew' },
  { id: 'sunny-pip', title: 'Sunny Pip', category: 'other', hair: 'buzzSprout', eyes: 'wink', mouth: 'bigGrin', detail: 'freckles', collar: 'crew' },
  { id: 'velvet-kai', title: 'Velvet Kai', category: 'female', hair: 'highPonytail', eyes: 'cheerful', mouth: 'warmSmile', detail: 'starClip', collar: 'crew' },
  { id: 'turbo-jay', title: 'Turbo Jay', category: 'male', hair: 'spiky', eyes: 'determined', mouth: 'smirk', detail: 'bandaid', collar: 'hoodie' },
  { id: 'mint-zen', title: 'Mint Zen', category: 'female', hair: 'longWavy', eyes: 'happyArc', mouth: 'warmSmile', detail: 'blush', collar: 'turtleneck' },
  { id: 'cosmic-rue', title: 'Cosmic Rue', category: 'female', hair: 'bob', eyes: 'squareGlasses', mouth: 'bigGrin', detail: 'none', collar: 'crew' },
  { id: 'breezy-leo', title: 'Breezy Leo', category: 'male', hair: 'curlyPuff', eyes: 'chill', mouth: 'smirk', detail: 'headphones', collar: 'hoodie' },
  { id: 'clover-may', title: 'Clover May', category: 'female', hair: 'spaceBuns', eyes: 'cheerful', mouth: 'catSmile', detail: 'freckles', collar: 'crew' },
  { id: 'ember-ash', title: 'Ember Ash', category: 'other', hair: 'shag', eyes: 'sideGlance', mouth: 'beardSmile', detail: 'none', collar: 'hoodie' },
  { id: 'indigo-ray', title: 'Indigo Ray', category: 'male', hair: 'beanie', eyes: 'cheerful', mouth: 'warmSmile', detail: 'none', collar: 'turtleneck' },

  { id: 'pebble-noa', title: 'Pebble Noa', category: 'female', hair: 'bob', eyes: 'roundGlasses', mouth: 'warmSmile', detail: 'blush', collar: 'turtleneck' },
  { id: 'spark-zev', title: 'Spark Zev', category: 'male', hair: 'topKnot', eyes: 'wink', mouth: 'bigGrin', detail: 'none', collar: 'hoodie' },
  { id: 'luna-faye', title: 'Luna Faye', category: 'female', hair: 'longWavy', eyes: 'chill', mouth: 'catSmile', detail: 'starClip', collar: 'crew' },
  { id: 'orbit-sam', title: 'Orbit Sam', category: 'male', hair: 'afroCrown', eyes: 'cheerful', mouth: 'bigGrin', detail: 'freckles', collar: 'hoodie' },
  { id: 'mellow-kit', title: 'Mellow Kit', category: 'other', hair: 'sweptFringe', eyes: 'happyArc', mouth: 'tinyO', detail: 'headphones', collar: 'crew' },
  { id: 'pixel-ari', title: 'Pixel Ari', category: 'female', hair: 'twinBuns', eyes: 'squareGlasses', mouth: 'smirk', detail: 'none', collar: 'hoodie' },
  { id: 'timber-cole', title: 'Timber Cole', category: 'male', hair: 'neatPart', eyes: 'cheerful', mouth: 'goateeGrin', detail: 'none', collar: 'turtleneck' },
  { id: 'doodle-ren', title: 'Doodle Ren', category: 'other', hair: 'buzzSprout', eyes: 'wide', mouth: 'tinyO', detail: 'bandaid', collar: 'crew' },
  { id: 'sage-mira', title: 'Sage Mira', category: 'female', hair: 'highPonytail', eyes: 'shades', mouth: 'smirk', detail: 'none', collar: 'turtleneck' },
  { id: 'cobalt-max', title: 'Cobalt Max', category: 'male', hair: 'spiky', eyes: 'roundGlasses', mouth: 'bigGrin', detail: 'freckles', collar: 'crew' },

  { id: 'wren-ivy', title: 'Wren Ivy', category: 'female', hair: 'shag', eyes: 'cheerful', mouth: 'warmSmile', detail: 'blush', collar: 'crew' },
  { id: 'sketch-finn', title: 'Sketch Finn', category: 'male', hair: 'beanie', eyes: 'shades', mouth: 'goateeGrin', detail: 'none', collar: 'hoodie' },
  { id: 'plum-zoe', title: 'Plum Zoe', category: 'female', hair: 'spaceBuns', eyes: 'wink', mouth: 'bigGrin', detail: 'starClip', collar: 'hoodie' },
  { id: 'drift-eli', title: 'Drift Eli', category: 'male', hair: 'longWavy', eyes: 'chill', mouth: 'deadpan', detail: 'headphones', collar: 'turtleneck' },
  { id: 'clover-bea', title: 'Clover Bea', category: 'female', hair: 'bob', eyes: 'happyArc', mouth: 'warmSmile', detail: 'freckles', collar: 'crew' },
  { id: 'nitro-dex', title: 'Nitro Dex', category: 'male', hair: 'curlyPuff', eyes: 'determined', mouth: 'bigGrin', detail: 'bandaid', collar: 'hoodie' },
  { id: 'hazel-dot', title: 'Hazel Dot', category: 'female', hair: 'twinBuns', eyes: 'roundGlasses', mouth: 'catSmile', detail: 'blush', collar: 'turtleneck' },
  { id: 'echo-tai', title: 'Echo Tai', category: 'other', hair: 'topKnot', eyes: 'sideGlance', mouth: 'smirk', detail: 'none', collar: 'crew' },
  { id: 'marlo-vibe', title: 'Marlo Vibe', category: 'male', hair: 'afroCrown', eyes: 'shades', mouth: 'warmSmile', detail: 'none', collar: 'turtleneck' },
  { id: 'fern-sky', title: 'Fern Sky', category: 'female', hair: 'sweptFringe', eyes: 'wide', mouth: 'warmSmile', detail: 'starClip', collar: 'crew' },

  { id: 'brisk-nico', title: 'Brisk Nico', category: 'male', hair: 'neatPart', eyes: 'squareGlasses', mouth: 'beardSmile', detail: 'none', collar: 'turtleneck' },
  { id: 'starry-nia', title: 'Starry Nia', category: 'female', hair: 'afroCrown', eyes: 'happyArc', mouth: 'bigGrin', detail: 'starClip', collar: 'crew' },
  { id: 'quark-rio', title: 'Quark Rio', category: 'other', hair: 'spiky', eyes: 'sideGlance', mouth: 'catSmile', detail: 'headphones', collar: 'hoodie' },
  { id: 'ginger-eve', title: 'Ginger Eve', category: 'female', hair: 'highPonytail', eyes: 'roundGlasses', mouth: 'warmSmile', detail: 'freckles', collar: 'turtleneck' },
  { id: 'atlas-ben', title: 'Atlas Ben', category: 'male', hair: 'buzzSprout', eyes: 'cheerful', mouth: 'beardSmile', detail: 'none', collar: 'hoodie' },
  { id: 'daisy-kim', title: 'Daisy Kim', category: 'female', hair: 'bob', eyes: 'shades', mouth: 'warmSmile', detail: 'none', collar: 'crew' },
  { id: 'jinx-troy', title: 'Jinx Troy', category: 'male', hair: 'shag', eyes: 'determined', mouth: 'goateeGrin', detail: 'bandaid', collar: 'hoodie' },
  { id: 'maple-ada', title: 'Maple Ada', category: 'female', hair: 'beanie', eyes: 'wink', mouth: 'catSmile', detail: 'freckles', collar: 'turtleneck' },
  { id: 'pulse-ken', title: 'Pulse Ken', category: 'male', hair: 'topKnot', eyes: 'squareGlasses', mouth: 'deadpan', detail: 'none', collar: 'turtleneck' },
  { id: 'coral-liv', title: 'Coral Liv', category: 'female', hair: 'longWavy', eyes: 'wide', mouth: 'bigGrin', detail: 'blush', collar: 'crew' },

  { id: 'otter-sid', title: 'Otter Sid', category: 'other', hair: 'curlyPuff', eyes: 'roundGlasses', mouth: 'tinyO', detail: 'freckles', collar: 'hoodie' },
  { id: 'frost-umi', title: 'Frost Umi', category: 'female', hair: 'twinBuns', eyes: 'chill', mouth: 'deadpan', detail: 'starClip', collar: 'turtleneck' },
  { id: 'ranger-gus', title: 'Ranger Gus', category: 'male', hair: 'neatPart', eyes: 'wink', mouth: 'beardSmile', detail: 'none', collar: 'crew' },
  { id: 'pixel-sue', title: 'Pixel Sue', category: 'female', hair: 'spaceBuns', eyes: 'cheerful', mouth: 'bigGrin', detail: 'headphones', collar: 'hoodie' },
  { id: 'koda-zack', title: 'Koda Zack', category: 'male', hair: 'sweptFringe', eyes: 'shades', mouth: 'smirk', detail: 'none', collar: 'hoodie' },
  { id: 'iris-blossom', title: 'Iris Blossom', category: 'female', hair: 'shag', eyes: 'roundGlasses', mouth: 'warmSmile', detail: 'starClip', collar: 'crew' },
  { id: 'blip-mo', title: 'Blip Mo', category: 'other', hair: 'buzzSprout', eyes: 'squareGlasses', mouth: 'smirk', detail: 'none', collar: 'turtleneck' },
  { id: 'blaze-rohan', title: 'Blaze Rohan', category: 'male', hair: 'spiky', eyes: 'happyArc', mouth: 'goateeGrin', detail: 'none', collar: 'crew' },
  { id: 'misty-claire', title: 'Misty Claire', category: 'female', hair: 'beanie', eyes: 'cheerful', mouth: 'warmSmile', detail: 'bandaid', collar: 'hoodie' },
  { id: 'nova-ace', title: 'Nova Ace', category: 'other', hair: 'topKnot', eyes: 'shades', mouth: 'catSmile', detail: 'headphones', collar: 'turtleneck' },
];

const PORTRAIT_PREFIX = 'portrait:';

export const isImageAvatarUrl = (value?: string | null): boolean => {
  if (!value) return false;
  return (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('/') ||
    value.startsWith('data:image/')
  );
};

export const formatPortraitAvatar = (presetId: string, accentHex: string): string => {
  return `${PORTRAIT_PREFIX}${presetId}:${accentHex}`;
};

export const parsePortraitAvatar = (
  value?: string | null
): { preset: PortraitPreset; accentHex: string } | null => {
  if (!value || !value.startsWith(PORTRAIT_PREFIX)) return null;
  const raw = value.slice(PORTRAIT_PREFIX.length);
  const lastColon = raw.lastIndexOf(':');
  const id = lastColon >= 0 ? raw.slice(0, lastColon) : raw;
  const hex = lastColon >= 0 ? raw.slice(lastColon + 1) : AVATAR_ACCENT_COLORS[2].hex;
  const preset = PORTRAIT_PRESETS.find((p) => p.id === id) || PORTRAIT_PRESETS[0];
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : AVATAR_ACCENT_COLORS[2].hex;
  return { preset, accentHex: validHex };
};

const hashString = (input: string): number => {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (input.charCodeAt(i) + ((hash << 5) - hash)) >>> 0;
  }
  return hash >>> 0;
};

export const getDefaultPortraitForUsername = (
  username: string,
  gender?: string
): { preset: PortraitPreset; accentHex: string } => {
  const safeName = username || 'SyncStream';
  const hash = hashString(safeName);
  const pool =
    gender === 'male' || gender === 'female' || gender === 'other'
      ? PORTRAIT_PRESETS.filter((p) => p.category === gender)
      : PORTRAIT_PRESETS;
  const preset = pool[(hash >>> 0) % pool.length] || PORTRAIT_PRESETS[0];
  const accentHex = (AVATAR_ACCENT_COLORS[(hash >>> 3) % AVATAR_ACCENT_COLORS.length] || AVATAR_ACCENT_COLORS[0]).hex;
  return { preset, accentHex };
};
