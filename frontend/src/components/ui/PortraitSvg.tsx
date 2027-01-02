import React from 'react';
import type {
  CollarStyle,
  DetailStyle,
  EyeStyle,
  HairStyle,
  MouthStyle,
  PortraitPreset,
} from '../../utils/portraitAvatars';

const INK = '#0B0D14';

const renderBackHair = (hair: HairStyle) => {
  switch (hair) {
    case 'bob':
      return (
        <path
          d="M28 58 C26 32, 42 20, 60 20 C78 20, 94 32, 92 58 L94 86 C86 90, 78 88, 76 80 L44 80 C42 88, 34 90, 26 86 Z"
          fill={INK}
        />
      );
    case 'longWavy':
      return (
        <path
          d="M27 56 C25 28, 42 18, 60 18 C78 18, 95 28, 93 56 C96 70, 90 82, 94 94 C82 98, 75 94, 75 84 L45 84 C45 94, 38 98, 26 94 C30 82, 24 70, 27 56 Z"
          fill={INK}
        />
      );
    case 'shag':
      return (
        <path
          d="M26 56 C24 30, 40 19, 60 19 C80 19, 96 30, 94 56 L99 74 L91 77 L94 88 L82 86 L40 86 L26 88 L29 77 L21 74 Z"
          fill={INK}
        />
      );
    case 'highPonytail':
      return (
        <g>
          <path d="M58 20 C76 12, 95 24, 96 48 C96 60, 88 68, 82 62 C84 48, 76 34, 62 32 Z" fill={INK} />
          <circle cx="62" cy="23" r="6" fill={INK} />
        </g>
      );
    case 'spaceBuns':
      return (
        <g>
          <circle cx="34" cy="28" r="11" fill={INK} />
          <circle cx="86" cy="28" r="11" fill={INK} />
        </g>
      );
    case 'twinBuns':
      return (
        <g>
          <circle cx="29" cy="54" r="11" fill={INK} />
          <circle cx="91" cy="54" r="11" fill={INK} />
        </g>
      );
    case 'topKnot':
      return (
        <g>
          <circle cx="60" cy="18" r="11" fill={INK} />
          <path d="M48 25 C54 20, 66 20, 72 25" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'afroCrown':
      return (
        <path
          d="M22 58 C17 45, 22 31, 32 25 C38 15, 51 12, 60 15 C69 12, 82 15, 88 25 C98 31, 103 45, 98 58 C100 68, 92 78, 84 78 L36 78 C28 78, 20 68, 22 58 Z"
          fill={INK}
        />
      );
    default:
      return null;
  }
};

const renderFrontHair = (hair: HairStyle) => {
  switch (hair) {
    case 'spiky':
      return (
        <path
          d="M34 50 C34 36, 40 28, 44 25 L49 17 L56 23 L64 15 L70 23 L80 19 L82 28 C87 34, 88 42, 86 50 C81 38, 70 35, 60 36 C50 35, 39 38, 34 50 Z"
          fill={INK}
        />
      );
    case 'curlyPuff':
      return (
        <path
          d="M33 52 C29 44, 33 34, 39 30 C40 21, 49 16, 58 20 C65 14, 77 17, 81 27 C89 31, 91 42, 87 52 C80 40, 71 36, 60 36 C49 36, 40 40, 33 52 Z"
          fill={INK}
        />
      );
    case 'buzzSprout':
      return (
        <g>
          <path d="M59 24 C57 17, 52 14, 48 15 C51 19, 55 21, 59 24 Z" fill={INK} />
          <path d="M60 24 C63 16, 69 13, 73 16 C69 20, 64 22, 60 24 Z" fill={INK} />
        </g>
      );
    case 'sweptFringe':
      return (
        <path
          d="M33 52 C32 32, 46 21, 62 21 C78 21, 88 32, 87 51 C82 40, 73 36, 64 38 C53 41, 42 41, 33 52 Z"
          fill={INK}
        />
      );
    case 'beanie':
      return (
        <g>
          <path d="M33 44 C34 22, 48 15, 60 15 C72 15, 86 22, 87 44 Z" fill={INK} />
          <circle cx="60" cy="14" r="5" fill={INK} />
          <rect x="31" y="38" width="58" height="10" rx="5" fill="#1F2430" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M40 38 V48 M50 38 V48 M60 38 V48 M70 38 V48 M80 38 V48" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.55" />
        </g>
      );
    case 'neatPart':
      return (
        <path
          d="M34 50 C34 31, 46 22, 61 22 C76 22, 86 31, 86 50 C81 40, 71 34, 57 34 C46 34, 39 40, 34 50 Z"
          fill={INK}
        />
      );
    case 'shag':
      return (
        <path
          d="M33 50 C36 32, 48 24, 60 24 C73 24, 84 32, 87 50 L79 41 L71 46 L63 38 L54 46 L45 40 Z"
          fill={INK}
        />
      );
    case 'bob':
    case 'longWavy':
    case 'highPonytail':
    case 'spaceBuns':
    case 'topKnot':
    case 'twinBuns':
    case 'afroCrown':
      return (
        <path
          d="M33 51 C34 32, 45 23, 60 23 C75 23, 86 32, 87 51 C80 41, 70 36, 60 38 C50 36, 40 41, 33 51 Z"
          fill={INK}
        />
      );
  }
};

const renderEyes = (eyes: EyeStyle) => {
  switch (eyes) {
    case 'wink':
      return (
        <g>
          <path d="M43 56 Q48 52 53 56" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="71" cy="56" r="3" fill={INK} />
          <circle cx="72" cy="55" r="1" fill="#FFFFFF" />
          <path d="M42 49 Q48 46 53 49" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M66 49 Q71 46 77 49" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'chill':
      return (
        <g>
          <path d="M43 55 H53" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M66 55 H76" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="48" cy="57" r="2.2" fill={INK} />
          <circle cx="71" cy="57" r="2.2" fill={INK} />
          <path d="M43 49 H53 M66 49 H76" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'happyArc':
      return (
        <g>
          <path d="M43 57 Q48 51 53 57" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M66 57 Q71 51 76 57" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M43 48 Q48 46 53 48 M66 48 Q71 46 76 48" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'wide':
      return (
        <g>
          <circle cx="48" cy="56" r="4.2" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
          <circle cx="71" cy="56" r="4.2" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
          <circle cx="48.5" cy="56" r="2" fill={INK} />
          <circle cx="71.5" cy="56" r="2" fill={INK} />
          <path d="M43 47 Q48 44 53 47 M66 47 Q71 44 76 47" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'roundGlasses':
      return (
        <g>
          <circle cx="48" cy="56" r="2.6" fill={INK} />
          <circle cx="71" cy="56" r="2.6" fill={INK} />
          <circle cx="48" cy="56" r="7.5" fill="none" stroke={INK} strokeWidth="2.3" />
          <circle cx="71" cy="56" r="7.5" fill="none" stroke={INK} strokeWidth="2.3" />
          <path d="M55.5 56 H63.5 M35 55 L40.5 56 M78.5 56 L84 55" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M43 46 Q48 44 53 46 M66 46 Q71 44 76 46" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'squareGlasses':
      return (
        <g>
          <circle cx="48" cy="56" r="2.5" fill={INK} />
          <circle cx="71" cy="56" r="2.5" fill={INK} />
          <rect x="40" y="50" width="16" height="12" rx="3" fill="none" stroke={INK} strokeWidth="2.5" />
          <rect x="63" y="50" width="16" height="12" rx="3" fill="none" stroke={INK} strokeWidth="2.5" />
          <path d="M56 55 H63 M34 54 L40 54 M79 54 L85 54" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M43 46 Q48 44 53 46 M66 46 Q71 44 76 46" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'shades':
      return (
        <g>
          <rect x="39" y="49" width="18" height="12" rx="3.5" fill={INK} />
          <rect x="62" y="49" width="18" height="12" rx="3.5" fill={INK} />
          <path d="M57 53 H62 M34 52 L39 52 M80 52 L85 52" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M43 52 L48 58 M66 52 L71 58" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'determined':
      return (
        <g>
          <circle cx="48" cy="56" r="2.9" fill={INK} />
          <circle cx="71" cy="56" r="2.9" fill={INK} />
          <path d="M42 48 L54 51 M77 48 L65 51" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'sideGlance':
      return (
        <g>
          <ellipse cx="48" cy="56" rx="4" ry="3.2" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <ellipse cx="71" cy="56" rx="4" ry="3.2" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <circle cx="50" cy="56" r="2" fill={INK} />
          <circle cx="73" cy="56" r="2" fill={INK} />
          <path d="M43 49 Q48 47 53 49 M66 49 Q71 47 76 49" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'cheerful':
    default:
      return (
        <g>
          <circle cx="48" cy="56" r="3" fill={INK} />
          <circle cx="71" cy="56" r="3" fill={INK} />
          <circle cx="49" cy="55" r="1" fill="#FFFFFF" />
          <circle cx="72" cy="55" r="1" fill="#FFFFFF" />
          <path d="M43 49 Q48 46 53 49 M66 49 Q71 46 76 49" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );
  }
};

const renderMouthAndBeard = (mouth: MouthStyle) => {
  switch (mouth) {
    case 'bigGrin':
      return (
        <path
          d="M50 70 Q60 80 70 70 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      );
    case 'smirk':
      return (
        <path
          d="M53 72 Q62 74 69 68"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'tinyO':
      return <circle cx="60" cy="72" r="3.2" fill={INK} />;
    case 'catSmile':
      return (
        <path
          d="M52 71 Q56 75 60 71 Q64 75 68 71"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'deadpan':
      return <path d="M53 72 H67" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />;
    case 'beardSmile':
      return (
        <g>
          <path
            d="M36 62 C36 78, 46 89, 60 89 C74 89, 84 78, 84 62 C80 68, 72 67, 67 66 C63 65, 57 65, 53 66 C48 67, 40 68, 36 62 Z"
            fill={INK}
          />
          <path d="M53 72 Q60 77 67 72" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'goateeGrin':
      return (
        <g>
          <path d="M50 78 C53 86, 67 86, 70 78 C66 81, 54 81, 50 78 Z" fill={INK} />
          <path d="M53 71 Q60 76 67 71" stroke={INK} strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'warmSmile':
    default:
      return (
        <path
          d="M52 71 Q60 77 68 71"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      );
  }
};

const renderDetails = (detail: DetailStyle) => {
  switch (detail) {
    case 'freckles':
      return (
        <g fill={INK} opacity="0.55">
          <circle cx="42" cy="64" r="1" />
          <circle cx="45" cy="66" r="1" />
          <circle cx="40" cy="67" r="1" />
          <circle cx="77" cy="64" r="1" />
          <circle cx="74" cy="66" r="1" />
          <circle cx="79" cy="67" r="1" />
        </g>
      );
    case 'blush':
      return (
        <g opacity="0.22" fill="#F43F5E">
          <ellipse cx="43" cy="64" rx="4.5" ry="2.2" />
          <ellipse cx="76" cy="64" rx="4.5" ry="2.2" />
        </g>
      );
    case 'bandaid':
      return (
        <g transform="translate(69 61) rotate(-14)">
          <rect x="0" y="0" width="11" height="5.5" rx="2" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
          <circle cx="5.5" cy="2.75" r="0.8" fill={INK} />
        </g>
      );
    case 'starClip':
      return (
        <path
          d="M78 32 L79.8 35.8 L84 36.4 L80.9 39.2 L81.7 43.3 L78 41.3 L74.3 43.3 L75.1 39.2 L72 36.4 L76.2 35.8 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    case 'headphones':
      return (
        <g>
          <path d="M29 56 C29 31, 42 20, 60 20 C78 20, 91 31, 91 56" stroke={INK} strokeWidth="4.2" fill="none" />
          <rect x="24" y="48" width="9" height="17" rx="4.5" fill={INK} stroke="#FFFFFF" strokeWidth="1.4" />
          <rect x="87" y="48" width="9" height="17" rx="4.5" fill={INK} stroke="#FFFFFF" strokeWidth="1.4" />
        </g>
      );
    default:
      return null;
  }
};

const renderCollar = (collar: CollarStyle) => {
  if (collar === 'hoodie') {
    return (
      <g>
        <path d="M39 95 Q60 107 81 95" stroke={INK} strokeWidth="2.6" fill="none" />
        <path d="M51 101 V113 M69 101 V113" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  if (collar === 'turtleneck') {
    return <rect x="48" y="87" width="24" height="11" rx="3" fill={INK} />;
  }
  return <path d="M47 94 Q60 102 73 94" stroke={INK} strokeWidth="2.5" fill="none" />;
};

export interface PortraitSvgProps {
  preset: PortraitPreset;
  accentHex: string;
  className?: string;
}

/**
 * Renders an original comic-ink SVG portrait over a customizable circular accent backdrop.
 */
export const PortraitSvg: React.FC<PortraitSvgProps> = ({ preset, accentHex, className = 'w-full h-full' }) => {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={preset.title}
    >
      {/* Accent Circle Backdrop */}
      <circle cx="60" cy="60" r="60" fill={accentHex} />

      {/* Back Hair Layer */}
      {renderBackHair(preset.hair)}

      {/* Shoulders & Neck */}
      <path
        d="M27 118 C29 98, 43 92, 60 92 C77 92, 91 98, 93 118 Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {renderCollar(preset.collar)}
      <path
        d="M52 79 V94 Q60 98 68 94 V79"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M53 83 Q60 88 67 83" fill={INK} opacity="0.16" />

      {/* Ears */}
      <circle cx="34" cy="60" r="5.5" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
      <circle cx="86" cy="60" r="5.5" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />

      {/* Head Silhouette */}
      <path
        d="M35 55 C35 37, 45 29, 60 29 C75 29, 85 37, 85 55 C85 74, 74 84, 60 84 C46 84, 35 74, 35 55 Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="2.8"
      />

      {/* Nose */}
      <path d="M59 58 L57 64 L61 65" stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Facial Details (freckles, blush, bandaid) */}
      {preset.detail !== 'headphones' && preset.detail !== 'starClip' && renderDetails(preset.detail)}

      {/* Eyes & Brows */}
      {renderEyes(preset.eyes)}

      {/* Mouth & Facial Hair */}
      {renderMouthAndBeard(preset.mouth)}

      {/* Front Hair / Beanie */}
      {renderFrontHair(preset.hair)}

      {/* Over-Hair Details (Star Clip / Headphones) */}
      {(preset.detail === 'headphones' || preset.detail === 'starClip') && renderDetails(preset.detail)}
    </svg>
  );
};
