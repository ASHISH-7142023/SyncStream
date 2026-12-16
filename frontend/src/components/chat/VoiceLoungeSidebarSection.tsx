import React from 'react';
import { Volume2, MicOff, VolumeX, Hash } from 'lucide-react';
import { useVoiceLounge } from '../../context/VoiceLoungeContext';
import { useAuth } from '../../context/AuthContext';
import { getAvatarForUser } from '../../utils/avatarHelper';

interface VoiceLoungeRoom {
  id: string;
  name: string;
  description?: string;
  isVoiceChannel?: boolean;
}

interface VoiceLoungeSidebarSectionProps {
  voiceRooms: VoiceLoungeRoom[];
  activeChatRoomId?: string;
  presenceUsers: Record<string, any>;
  onOpenCreateModal: () => void;
  onOpenRoomChat: (roomId: string) => void;
}

/**
 * Displays persistent drop-in Voice Lounges in the room sidebar with live participant
 * avatars, speaking rings, mute/deafen indicators, and one-click join.
 */
export const VoiceLoungeSidebarSection: React.FC<VoiceLoungeSidebarSectionProps> = ({
  voiceRooms,
  activeChatRoomId,
  presenceUsers,
  onOpenCreateModal,
  onOpenRoomChat,
}) => {
  const { user } = useAuth();
  const { lounges, activeLoungeId, joinLounge, leaveLounge } = useVoiceLounge();

  return (
    <div>
      <div className="flex items-center justify-between px-3 mb-2">
        <h3 className="text-[13px] font-semibold text-gray-300/90 tracking-wider">VOICE LOUNGES</h3>
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="text-text-muted hover:text-white transition-colors cursor-pointer"
          title="Create Voice Lounge"
        >
          <svg fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg"><line x1="12" x2="12" y1="5" y2="19"></line><line x1="5" x2="19" y1="12" y2="12"></line></svg>
        </button>
      </div>

      {voiceRooms.length === 0 ? (
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="w-full px-3 py-2 text-sm text-gray-300 hover:text-white bg-white/[0.02] hover:bg-white/5 border border-dashed border-white/10 rounded-lg text-left transition-colors cursor-pointer"
        >
          + Create a Voice Lounge
        </button>
      ) : (
        <ul className="space-y-1">
          {voiceRooms.map((room) => {
            const participants = lounges[room.id] || [];
            const isConnectedHere = activeLoungeId === room.id;
            const isChatFocused = activeChatRoomId === room.id;

            return (
              <li key={room.id}>
                <div
                  className={`group w-full flex items-center justify-between px-2.5 py-2 text-[15px] rounded-lg transition-colors ${
                    isConnectedHere
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                      : isChatFocused
                      ? 'bg-[#4c1d95]/30 text-white'
                      : 'text-gray-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => (isConnectedHere ? leaveLounge() : joinLounge(room.id, room.name))}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    title={isConnectedHere ? 'Click to leave Voice Lounge' : 'One-click join Voice Lounge'}
                  >
                    <Volume2
                      size={17}
                      className={`shrink-0 ${isConnectedHere ? 'text-emerald-400' : 'opacity-80'}`}
                    />
                    <span className="truncate font-medium">{room.name}</span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {participants.length > 0 && (
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-white/10 text-gray-100">
                        {participants.length}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRoomChat(room.id);
                      }}
                      className="p-1 rounded hover:bg-white/10 text-text-muted hover:text-white opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title={`Open #${room.name} chat`}
                    >
                      <Hash size={13} />
                    </button>
                  </div>
                </div>

                {/* Live Who's-In-Call Participant Roster */}
                {participants.length > 0 && (
                  <ul className="mt-1 ml-5 pl-2.5 border-l border-white/10 space-y-1">
                    {participants.map((p) => {
                      const avatarDisplay = p.avatar || getAvatarForUser(p.username, presenceUsers);
                      const isMe = p.userId === user?.id;
                      const isAvatarImage = avatarDisplay.startsWith('http') || avatarDisplay.startsWith('/');
                      return (
                        <li
                          key={p.userId}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-sm text-gray-200 bg-black/15"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-sm shrink-0 overflow-hidden bg-[#8b5cf6]/20 transition-all ${
                                p.speaking && !p.muted && !p.deafened
                                  ? 'ring-2 ring-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                                  : ''
                              }`}
                            >
                              {isAvatarImage ? (
                                <img src={avatarDisplay} alt={p.username} className="w-full h-full object-cover" />
                              ) : (
                                avatarDisplay
                              )}
                            </div>
                            <span className={`truncate ${isMe ? 'text-white font-semibold' : ''}`}>
                              {p.username}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {p.pttActive && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#8b5cf6]/30 text-[#ddd6fe] font-semibold">
                                PTT
                              </span>
                            )}
                            {p.muted && (
                              <span title="Muted">
                                <MicOff size={13} className="text-red-400" />
                              </span>
                            )}
                            {p.deafened && (
                              <span title="Deafened">
                                <VolumeX size={13} className="text-red-400" />
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
