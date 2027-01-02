import { useState } from 'react';
import { cn } from '../../lib/utils';
import UserAvatar from './UserAvatar';
import { isImageAvatarUrl } from '../../utils/portraitAvatars';

export interface Avatar {
  imageUrl?: string;
  avatar?: string;
  username?: string;
  profileUrl?: string;
  alt?: string;
  fallbackText?: string;
}

export interface AvatarCirclesProps {
  /** The class name to be applied to the component. */
  className?: string;
  /** Optional class override for individual avatar circles (size/border). */
  avatarClassName?: string;
  /** Optional class override for the trailing count circle. */
  countClassName?: string;
  /** Extra count shown in the trailing `+N` circle when greater than `0`. */
  numPeople?: number;
  /** Optional custom label for the trailing circle (defaults to `+{numPeople}`). */
  countLabel?: string;
  /** List of avatars with image URL or comic portrait token, optional profile URL, and optional alt. */
  avatarUrls: Avatar[];
}

const FALLBACK_BG_CLASSES = [
  'bg-[#7C3AED]',
  'bg-[#10B981]',
  'bg-orange-500',
  'bg-blue-500',
];

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Overlapping circular avatar stack with optional trailing count badge.
 */
export const AvatarCircles = ({
  numPeople,
  countLabel,
  className,
  avatarClassName,
  countClassName,
  avatarUrls,
}: AvatarCirclesProps) => {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const showCountBadge = Boolean(countLabel) || (numPeople ?? 0) > 0;
  const badgeText = countLabel ?? `+${numPeople}`;

  return (
    <div className={cn('z-10 flex items-center -space-x-4 rtl:space-x-reverse', className)}>
      {avatarUrls.map((url, index) => {
        const altText = url.alt ?? `Avatar ${index + 1}`;
        const portraitToken = url.avatar || (url.imageUrl && !isImageAvatarUrl(url.imageUrl) ? url.imageUrl : undefined);
        const shouldRenderPortrait = Boolean(portraitToken) || !url.imageUrl;
        const hasFailed = Boolean(failedImages[index]);
        const itemContent = shouldRenderPortrait ? (
          <UserAvatar
            username={url.username || altText}
            avatar={portraitToken}
            className={cn(
              'h-10 w-10 rounded-full border-2 border-[#050614] shrink-0 bg-[#1b2336]',
              avatarClassName
            )}
          />
        ) : hasFailed ? (
          <div
            role="img"
            aria-label={altText}
            title={altText}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#050614] text-xs font-bold text-white shrink-0 select-none',
              FALLBACK_BG_CLASSES[index % FALLBACK_BG_CLASSES.length],
              avatarClassName
            )}
          >
            {url.fallbackText ?? getInitials(altText)}
          </div>
        ) : (
          <img
            className={cn(
              'h-10 w-10 rounded-full border-2 border-[#050614] object-cover shrink-0 bg-[#1b2336]',
              avatarClassName
            )}
            src={url.imageUrl}
            width={40}
            height={40}
            alt={altText}
            title={altText}
            onError={() =>
              setFailedImages((prev) => (prev[index] ? prev : { ...prev, [index]: true }))
            }
          />
        );

        const wrapperClass =
          'rounded-full transition-transform duration-200 hover:scale-110 hover:z-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]';

        return url.profileUrl ? (
          <a
            key={`${url.profileUrl}-${url.imageUrl || url.avatar || altText}-${index}`}
            className={wrapperClass}
            href={url.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {itemContent}
          </a>
        ) : (
          <div key={`${url.imageUrl || url.avatar || altText}-${index}`} className={wrapperClass}>
            {itemContent}
          </div>
        );
      })}
      {showCountBadge && (
        <span
          className={cn(
            'z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#050614] bg-[#252d41] text-center text-xs font-semibold text-white shrink-0 select-none',
            countClassName
          )}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};
