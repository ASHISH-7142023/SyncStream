import React from 'react';
import { resolveUserAvatar } from '../../utils/avatarHelper';
import { PortraitSvg } from './PortraitSvg';

interface UserAvatarProps {
  username: string;
  avatar?: string | null;
  presenceUsers?: Record<string, any>;
  className?: string;
}

/**
 * Renders either an uploaded custom photo or an original comic-ink illustrated
 * portrait avatar inside a rounded avatar container.
 */
const UserAvatar: React.FC<UserAvatarProps> = ({
  username,
  avatar,
  presenceUsers,
  className = 'w-10 h-10',
}) => {
  const resolved = resolveUserAvatar(avatar, username, presenceUsers);

  return (
    <div
      className={`rounded-full overflow-hidden flex items-center justify-center shrink-0 aspect-square select-none ${className}`}
    >
      {resolved.kind === 'image' ? (
        <img
          src={resolved.src}
          alt={username || 'User avatar'}
          className="w-full h-full object-cover"
        />
      ) : (
        <PortraitSvg preset={resolved.preset} accentHex={resolved.accentHex} className="w-full h-full" />
      )}
    </div>
  );
};

export default UserAvatar;
