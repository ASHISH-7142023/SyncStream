import React from 'react';
import globalGroupChatIcon from '../../assets/Global Group Chat Icon.png';
import privateRoomLockIcon from '../../assets/Private Room Lock Icon.png';

export interface RoomIconProps {
  roomName?: string;
  isPrivate?: boolean;
  isVoiceChannel?: boolean;
  isGlobal?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fallbackHashClassName?: string;
}

const IMAGE_SIZE_CLASSES: Record<NonNullable<RoomIconProps['size']>, string> = {
  xs: 'w-4 h-4 scale-[1.25]',
  sm: 'w-5 h-5 scale-[1.35]',
  md: 'w-7 h-7 scale-[1.25]',
  lg: 'w-9 h-9 scale-[1.2]',
  xl: 'w-14 h-14 scale-[1.2]',
};

/**
 * Renders the appropriate icon for global group chat rooms, private rooms, voice lounges, and public channels.
 */
const RoomIcon: React.FC<RoomIconProps> = ({
  roomName,
  isPrivate,
  isVoiceChannel,
  isGlobal,
  size = 'sm',
  fallbackHashClassName = 'text-lg opacity-70 font-light',
}) => {
  const imgSize = IMAGE_SIZE_CLASSES[size];

  if (isPrivate) {
    return (
      <img
        src={privateRoomLockIcon}
        alt="Private Room"
        className={`${imgSize} object-contain shrink-0`}
      />
    );
  }

  if (isVoiceChannel) {
    return size === 'lg' || size === 'xl' ? (
      <span aria-label="Voice Lounge">🔊</span>
    ) : (
      <i className="fa-solid fa-volume-high text-emerald-400 text-xs shrink-0" />
    );
  }

  const normalizedName = roomName?.trim().toLowerCase();
  if (isGlobal || normalizedName === 'general') {
    return (
      <img
        src={globalGroupChatIcon}
        alt="Global Group Chat"
        className={`${imgSize} object-contain shrink-0`}
      />
    );
  }

  return <span className={fallbackHashClassName}>#</span>;
};

export default RoomIcon;
