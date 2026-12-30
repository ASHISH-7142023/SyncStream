import React, { useState } from 'react';
import {
  Bell,
  Search,
  Pin,
  Users,
  Palette,
  Paintbrush,
  Video,
  Volume2,
  Plus,
  Smile,
  Paperclip,
  Flame,
  Gamepad2,
  BarChart3,
  Mic,
  Send,
  Star,
  MoreVertical,
  Headphones,
  PhoneOff,
  Check,
  MessageSquare,
} from 'lucide-react';
import RoomIcon from './RoomIcon';

export interface AppPreviewMockupProps {
  variant?: 'landing' | 'auth';
  onActionNotice?: (message: string) => void;
}

interface PreviewRoom {
  id: string;
  name: string;
  description: string;
  isGlobal?: boolean;
  isPrivate?: boolean;
  unread?: number;
  hasMention?: boolean;
}

const PREVIEW_ROOMS: PreviewRoom[] = [
  {
    id: 'general',
    name: 'General',
    description: 'Global community workspace & real-time updates',
    isGlobal: true,
  },
  {
    id: 'developers',
    name: 'developers',
    description: 'Development discussions & architecture',
    unread: 2,
    hasMention: true,
  },
  {
    id: 'core-team',
    name: 'Core Team',
    description: 'Private engineering & launch room',
    isPrivate: true,
  },
  {
    id: 'design',
    name: 'design',
    description: 'UI systems, Whiteboard & Skribbl ideation',
  },
];

const PREVIEW_MEMBERS = [
  { name: 'Ashish', avatar: '🦁', status: 'Online', dot: 'bg-emerald-500', role: 'ADMIN' },
  { name: 'Sarah', avatar: '🦄', status: 'Online', dot: 'bg-emerald-500' },
  { name: 'David', avatar: '🦊', status: 'In Chill Lounge', dot: 'bg-emerald-400' },
  { name: 'Emily', avatar: '🦉', status: 'Away', dot: 'bg-amber-400' },
  { name: 'Michael', avatar: '🐼', status: 'Online', dot: 'bg-emerald-500' },
  { name: 'Rachel', avatar: '🐨', status: 'Offline', dot: 'bg-zinc-600' },
  { name: 'James', avatar: '🦖', status: 'Offline', dot: 'bg-zinc-600' },
];

/**
 * Interactive preview of the current SyncStream workspace (dark obsidian `#0f111a`/`#151723` theme,
 * Drop-in Voice Lounges, Global & Private RoomIcon assets, animal avatars, live Poll, and full composer)
 * rendered inside Landing, Login, and Register pages.
 */
const AppPreviewMockup: React.FC<AppPreviewMockupProps> = ({
  variant = 'landing',
  onActionNotice,
}) => {
  const isLanding = variant === 'landing';
  const [selectedRoomId, setSelectedRoomId] = useState<string>(isLanding ? 'developers' : 'general');
  const [voiceConnected, setVoiceConnected] = useState<boolean>(true);
  const [selectedPollOption, setSelectedPollOption] = useState<number>(0);
  const [isStarred, setIsStarred] = useState<boolean>(true);

  const activeRoom = PREVIEW_ROOMS.find((r) => r.id === selectedRoomId) || PREVIEW_ROOMS[0];

  const notify = (msg: string) => {
    if (onActionNotice) {
      onActionNotice(msg);
    }
  };

  return (
    <div
      className={`relative w-full rounded-2xl bg-[#0f111a] border border-white/10 shadow-[0_25px_70px_rgba(0,0,0,0.65)] overflow-hidden flex text-left select-none ${
        isLanding ? 'h-[600px] xl:h-[630px]' : 'h-[355px] xl:h-[375px]'
      }`}
    >
      {/* Left Navigation Sidebar (#151723 matching RoomChatPage) */}
      <aside
        className={`bg-[#151723] border-r border-white/5 flex flex-col shrink-0 ${
          isLanding ? 'w-52 sm:w-56' : 'w-44 sm:w-48'
        }`}
      >
        {/* Brand Topbar */}
        <div
          className={`flex items-center justify-between border-b border-white/5 shrink-0 ${
            isLanding ? 'h-14 px-3.5' : 'h-11 px-3'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/chat.png"
              alt="SyncStream"
              className={`${isLanding ? 'w-7 h-7' : 'w-6 h-6'} object-contain shrink-0`}
            />
            <img
              src="/name.png"
              alt="SyncStream"
              className={`${isLanding ? 'h-6 w-24' : 'h-5 w-20'} object-contain shrink-0`}
            />
          </div>
          {isLanding && (
            <button
              type="button"
              onClick={() => notify('Real-time notifications sync across rooms, mentions, and voice lounges.')}
              className="relative p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#8b5cf6] ring-2 ring-[#151723]" />
            </button>
          )}
        </div>

        {/* Navigation + Voice Lounges + Rooms */}
        <div className={`flex-1 overflow-hidden flex flex-col ${isLanding ? 'py-3 px-2.5 gap-4' : 'py-2 px-2 gap-2.5'}`}>
          {isLanding && (
            <ul className="space-y-1">
              {[
                { label: 'Home', icon: '/home_logo.png', scale: true },
                { label: 'Rooms Feed', icon: '/chat.png', scale: false },
                { label: 'My Profile', icon: '/person_logo.png', scale: false },
                { label: 'Friends', icon: '/friends_logo.png', scale: true },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => notify(`Sign in to open ${item.label}.`)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] font-medium rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left cursor-pointer"
                  >
                    <img
                      src={item.icon}
                      alt={item.label}
                      className={`w-4 h-4 object-contain opacity-90 shrink-0 ${item.scale ? 'scale-[1.25]' : ''}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Drop-In Voice Lounges */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className={`${isLanding ? 'text-[11px]' : 'text-[10px]'} font-semibold text-gray-400 tracking-wider uppercase`}>
                Voice Lounges
              </span>
              <Plus className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <button
              type="button"
              onClick={() => {
                setVoiceConnected((prev) => !prev);
                notify(voiceConnected ? 'Left Chill Lounge preview.' : 'Joined Drop-In Voice Lounge!');
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                voiceConnected
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                  : 'text-gray-300 hover:bg-white/5'
              } ${isLanding ? 'text-[13px]' : 'text-xs'}`}
            >
              <span className="flex items-center gap-1.5 truncate font-medium">
                <Volume2 className={`w-3.5 h-3.5 shrink-0 ${voiceConnected ? 'text-emerald-400' : 'text-gray-400'}`} />
                <span className="truncate">Chill Lounge</span>
              </span>
              <span className="flex items-center -space-x-1 shrink-0">
                <span className="w-4 h-4 rounded-full bg-[#1f2233] border border-[#151723] text-[9px] flex items-center justify-center">🦁</span>
                <span className="w-4 h-4 rounded-full bg-[#1f2233] border border-[#151723] text-[9px] flex items-center justify-center">🐼</span>
                <span className="ml-1.5 text-[10px] font-bold px-1 rounded-full bg-white/10 text-gray-200">3</span>
              </span>
            </button>
          </div>

          {/* Rooms List with Custom RoomIcon */}
          <div className="min-h-0">
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className={`${isLanding ? 'text-[11px]' : 'text-[10px]'} font-semibold text-gray-400 tracking-wider uppercase`}>
                Rooms
              </span>
              <Plus className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <ul className="space-y-0.5">
              {PREVIEW_ROOMS.slice(0, isLanding ? 4 : 3).map((room) => {
                const active = room.id === activeRoom.id;
                return (
                  <li key={room.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedRoomId(room.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors text-left cursor-pointer ${
                        isLanding ? 'text-[13px]' : 'text-xs'
                      } ${
                        active
                          ? 'bg-[#4c1d95]/50 text-white font-semibold'
                          : 'text-gray-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <RoomIcon
                          roomName={room.name}
                          isGlobal={room.isGlobal}
                          isPrivate={room.isPrivate}
                          size="xs"
                          fallbackHashClassName="text-sm opacity-65 font-light"
                        />
                        <span className="truncate">{room.name}</span>
                      </span>
                      {room.hasMention && !active && (
                        <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] shrink-0" />
                      )}
                      {room.unread && !active && (
                        <span className="bg-[#8b5cf6] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                          {room.unread}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Voice Lounge Controls Dock (Landing preview) */}
        {isLanding && voiceConnected && (
          <div className="mx-2.5 mb-2 px-2.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Voice Connected
              </div>
              <div className="text-[10px] text-gray-400 truncate">Chill Lounge · Live</div>
            </div>
            <div className="flex items-center gap-1 text-gray-300 shrink-0">
              <Mic className="w-3.5 h-3.5 hover:text-white" />
              <Headphones className="w-3.5 h-3.5 hover:text-white" />
              <button
                type="button"
                onClick={() => setVoiceConnected(false)}
                className="text-rose-400 hover:text-rose-300 cursor-pointer"
                aria-label="Leave lounge"
              >
                <PhoneOff className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Current User Profile Block */}
        <div
          onClick={() => notify('Profiles sync status, bio, and custom animal avatars in real time.')}
          className={`border-t border-white/5 flex items-center justify-between hover:bg-white/[0.03] transition-colors cursor-pointer shrink-0 ${
            isLanding ? 'px-3 py-2.5' : 'px-2.5 py-2'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div
                className={`${
                  isLanding ? 'w-9 h-9 text-lg' : 'w-7 h-7 text-sm'
                } rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center`}
              >
                🦁
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#151723]" />
            </div>
            <div className="min-w-0">
              <div className={`${isLanding ? 'text-[13px]' : 'text-xs'} font-semibold text-white truncate`}>
                Ashish
              </div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <span>Online</span>
              </div>
            </div>
          </div>
          <MoreVertical className="w-3.5 h-3.5 text-gray-500 shrink-0" />
        </div>
      </aside>

      {/* Main Chat Pane (#0f111a matching RoomChatPage) */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0f111a]">
        {/* Chat Header */}
        <div
          className={`flex items-center justify-between border-b border-white/5 bg-[#151723]/60 backdrop-blur-sm shrink-0 ${
            isLanding ? 'h-14 px-4' : 'h-11 px-3'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <RoomIcon
              roomName={activeRoom.name}
              isGlobal={activeRoom.isGlobal}
              isPrivate={activeRoom.isPrivate}
              size={isLanding ? 'sm' : 'xs'}
              fallbackHashClassName="text-base text-gray-400 font-light"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`${isLanding ? 'text-sm' : 'text-xs'} font-semibold text-white truncate`}>
                  {activeRoom.name}
                </span>
                <button
                  type="button"
                  onClick={() => setIsStarred((prev) => !prev)}
                  className={`cursor-pointer shrink-0 ${isStarred ? 'text-amber-400' : 'text-gray-500'}`}
                  aria-label="Favorite room"
                >
                  <Star className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
              {isLanding && (
                <p className="text-[11px] text-gray-400 truncate">{activeRoom.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-gray-400">
            {isLanding && (
              <>
                <div className="hidden 2xl:flex items-center -space-x-1.5 pr-2 border-r border-white/5">
                  {['🦁', '🦄', '🦊', '🦉'].map((emoji, idx) => (
                    <span
                      key={idx}
                      className="w-6 h-6 rounded-full border-2 border-[#0f111a] bg-[#1f2233] flex items-center justify-center text-xs"
                    >
                      {emoji}
                    </span>
                  ))}
                </div>
                <Search className="w-3.5 h-3.5 hover:text-white hidden sm:block" />
                <Pin className="w-3.5 h-3.5 hover:text-white hidden sm:block" />
                <Users className="w-3.5 h-3.5 text-[#a78bfa] hidden sm:block" />
                <Palette className="w-3.5 h-3.5 hover:text-white" />
                <Paintbrush className="w-3.5 h-3.5 hover:text-sky-400" />
              </>
            )}
            <button
              type="button"
              onClick={() => notify('One-click WebRTC video calls & screen sharing are built into every room.')}
              className={`bg-[#8b5cf6]/20 hover:bg-[#8b5cf6]/30 text-[#a78bfa] border border-[#8b5cf6]/30 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isLanding ? 'px-2.5 py-1 text-[11px]' : 'px-2 py-1 text-[10px]'
              }`}
            >
              <Video className="w-3 h-3" />
              <span>Join Call</span>
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div
          className={`flex-1 min-h-0 overflow-hidden flex flex-col justify-center ${
            isLanding ? 'px-4 py-3 gap-3' : 'px-3 py-1.5 gap-2'
          }`}
        >
          {/* Msg 1 */}
          <div className="flex items-start gap-2.5">
            <div
              className={`${
                isLanding ? 'w-8 h-8 text-base' : 'w-6 h-6 text-xs'
              } rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center shrink-0`}
            >
              🦁
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className={`${isLanding ? 'text-[13px]' : 'text-[11px]'} font-semibold text-white`}>
                  Ashish
                </span>
                <span className="text-[10px] text-gray-500">10:30 AM</span>
              </div>
              <p className={`${isLanding ? 'text-[13px]' : 'text-[11px]'} text-gray-200 leading-snug mt-0.5`}>
                Drop-in Voice Lounges, Whiteboard &amp; Skribbl rooms are live! 🚀
              </p>
              {isLanding && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#8b5cf6]/20 border border-[#8b5cf6]/50 text-[10px] text-white font-medium">
                    🔥 4
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#1f2233] border border-white/10 text-[10px] text-gray-300">
                    👍 3
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Msg 2 */}
          <div className="flex items-start gap-2.5">
            <div
              className={`${
                isLanding ? 'w-8 h-8 text-base' : 'w-6 h-6 text-xs'
              } rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center shrink-0`}
            >
              🦄
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className={`${isLanding ? 'text-[13px]' : 'text-[11px]'} font-semibold text-white`}>
                  Sarah
                </span>
                <span className="text-[10px] text-gray-500">10:31 AM</span>
              </div>
              <p className={`${isLanding ? 'text-[13px]' : 'text-[11px]'} text-gray-200 leading-snug mt-0.5`}>
                Chill Lounge audio is crystal clear — loving the dark UI.
              </p>
              {isLanding && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#a78bfa] bg-[#8b5cf6]/10 border border-[#8b5cf6]/20 px-2 py-0.5 rounded-md">
                  <MessageSquare className="w-3 h-3" />
                  <span>2 replies</span>
                </div>
              )}
            </div>
          </div>

          {/* Msg 3: Live Poll Card (landing & auth) */}
          <div className="flex items-start gap-2.5">
            <div
              className={`${
                isLanding ? 'w-8 h-8 text-base' : 'w-6 h-6 text-xs'
              } rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center shrink-0`}
            >
              🦊
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className={`${isLanding ? 'text-[13px]' : 'text-[11px]'} font-semibold text-white`}>
                  David
                </span>
                <span className="text-[10px] text-gray-500">10:33 AM</span>
                <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  Live Poll
                </span>
              </div>
              <div className={`mt-1 rounded-xl bg-[#151723] border border-white/10 ${isLanding ? 'p-3 max-w-md' : 'p-2'}`}>
                <div className={`${isLanding ? 'text-xs mb-2' : 'text-[11px] mb-1.5'} font-semibold text-white`}>
                  Next Friday team session?
                </div>
                <div className={isLanding ? 'space-y-1.5' : 'space-y-1'}>
                  {[
                    { label: 'Skribbl.io + Voice Lounge', pct: 68 },
                    { label: 'Architecture Whiteboard', pct: 32 },
                  ].map((opt, idx) => {
                    const checked = selectedPollOption === idx;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedPollOption(idx)}
                        className={`relative w-full overflow-hidden rounded-lg border px-2.5 ${
                          isLanding ? 'py-1.5' : 'py-1'
                        } text-left transition-colors cursor-pointer ${
                          checked ? 'border-[#8b5cf6]/70 bg-[#8b5cf6]/10' : 'border-white/10 bg-[#0f111a]/60'
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[#8b5cf6]/20 transition-all"
                          style={{ width: `${opt.pct}%` }}
                        />
                        <div className={`relative flex items-center justify-between ${isLanding ? 'text-[11px]' : 'text-[10px]'}`}>
                          <span className="flex items-center gap-1.5 text-gray-100 font-medium truncate">
                            {checked && <Check className="w-3 h-3 text-[#a78bfa] shrink-0" />}
                            <span className="truncate">{opt.label}</span>
                          </span>
                          <span className="text-gray-300 font-semibold ml-2">{opt.pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Msg 4 (extra depth on landing) */}
          {isLanding && (
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center text-base shrink-0">
                🦉
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[13px] font-semibold text-white">Emily</span>
                  <span className="text-[10px] text-gray-500">10:35 AM</span>
                </div>
                <p className="text-[13px] text-gray-200 leading-snug mt-0.5">
                  Voted! Also pinned the deployment checklist in{' '}
                  <span className="text-[#a78bfa] bg-[#8b5cf6]/10 px-1.5 py-0.5 rounded">#core-team</span>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Typing indicator + Full 2-Row Composer */}
        <div className={isLanding ? 'px-4 pb-3.5 pt-1' : 'px-3 pb-2.5 pt-0.5'}>
          <div className="text-[11px] text-[#a78bfa] mb-1.5 flex items-center gap-1.5">
            <span className="flex gap-0.5">
              <span className="w-1 h-1 rounded-full bg-[#a78bfa] animate-bounce" />
              <span className="w-1 h-1 rounded-full bg-[#a78bfa] animate-bounce" style={{ animationDelay: '0.15s' }} />
              <span className="w-1 h-1 rounded-full bg-[#a78bfa] animate-bounce" style={{ animationDelay: '0.3s' }} />
            </span>
            <span>Michael is typing...</span>
          </div>

          <div className="bg-[#151723] border border-white/10 rounded-xl shadow-lg">
            <div className={`${isLanding ? 'px-3.5 pt-2.5 pb-1.5 text-[13px]' : 'px-3 pt-2 pb-1 text-xs'} text-gray-400`}>
              Type a message...
            </div>
            <div className="flex items-center justify-between px-2.5 pb-2 pt-1 text-gray-400">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => notify('Quick Actions menu: Upload files, Polls, Tic-Tac-Toe, Skribbl & Whiteboard.')}
                  className="p-1.5 hover:bg-white/5 hover:text-white rounded-lg cursor-pointer"
                  aria-label="Quick Actions"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {isLanding && (
                  <span className="px-1.5 py-0.5 text-[11px] font-serif font-bold hover:text-white">Aa</span>
                )}
                <Smile className="w-3.5 h-3.5 mx-1 hover:text-white" />
                <span className="text-xs font-bold px-1 hover:text-white">@</span>
              </div>

              <div className="flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 hover:text-white hidden sm:block" />
                <Flame className="w-3.5 h-3.5 hover:text-orange-400" />
                <Gamepad2 className="w-3.5 h-3.5 hover:text-amber-400" />
                <Paintbrush className="w-3.5 h-3.5 hover:text-sky-400" />
                <BarChart3 className="w-3.5 h-3.5 hover:text-emerald-400" />
                <Mic className="w-3.5 h-3.5 hover:text-rose-400" />
                <button
                  type="button"
                  onClick={() => notify('Sign in or create an account to start chatting in live rooms!')}
                  className={`rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white flex items-center justify-center shadow-md shadow-[#7c3aed]/30 cursor-pointer ${
                    isLanding ? 'p-1.5' : 'p-1.5'
                  }`}
                  aria-label="Send preview message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Members Sidebar (Landing xl+) */}
      {isLanding && (
        <aside className="hidden xl:flex w-48 bg-[#151723] border-l border-white/5 flex-col shrink-0">
          <div className="h-14 px-3.5 border-b border-white/5 flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold text-white">
              Members <span className="text-gray-400 font-normal">({PREVIEW_MEMBERS.length})</span>
            </span>
          </div>
          <div className="flex-1 overflow-hidden p-3 space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Online — 5
            </div>
            {PREVIEW_MEMBERS.slice(0, 5).map((member) => (
              <div key={member.name} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative w-7 h-7 rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center text-sm shrink-0">
                    {member.avatar}
                    <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${member.dot} border-2 border-[#151723]`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-medium text-white truncate">{member.name}</span>
                      {member.role && (
                        <span className="text-[8px] font-bold px-1 py-0.2 rounded bg-[#8b5cf6]/25 text-[#c4b5fd]">
                          {member.role}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-400 truncate">{member.status}</div>
                  </div>
                </div>
              </div>
            ))}
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 pt-2">
              Offline — 2
            </div>
            {PREVIEW_MEMBERS.slice(5).map((member) => (
              <div key={member.name} className="flex items-center gap-2 opacity-60">
                <div className="relative w-7 h-7 rounded-full bg-[#1f2233] border border-white/10 flex items-center justify-center text-sm grayscale shrink-0">
                  {member.avatar}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-gray-300 truncate">{member.name}</div>
                  <div className="text-[10px] text-gray-500">{member.status}</div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
};

export default AppPreviewMockup;
