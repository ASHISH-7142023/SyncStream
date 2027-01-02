import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { fileService } from '../services/fileService';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import RoomIcon from '../components/ui/RoomIcon';
import { getAvatarForUser } from '../utils/avatarHelper';
import { useToast } from '../context/ToastContext';
import { useNotification } from '../context/NotificationContext';
import { GlobalSearchModal } from '../components/modals/GlobalSearchModal';
import { NotificationBell } from '../components/notifications/NotificationBell';
import { getRoomMemberCount, openRoomWithAutoJoin, type RoomSummary } from '../utils/roomHelper';

type Room = RoomSummary;

/**
 * Main dashboard layout featuring global statistics and room feed.
 */
const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { unreadRoomCounts, presenceUsers, connectionStatus } = useSocket();
  const { activities, hasMoreActivities, loadingMoreActivities, loadMoreActivities, notifications } = useNotification();
  const navigate = useNavigate();
  const { rooms, fetchRooms, onOpenCreateModal } = useOutletContext<{ 
    rooms: Room[]; 
    fetchRooms?: () => Promise<void>;
    onOpenCreateModal: () => void;
  }>();

  const [showTip, setShowTip] = useState(true);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [workspaceSummary, setWorkspaceSummary] = useState({ messagesToday: 0, filesShared: 0 });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

  const latestActivityId = activities[0]?.id;

  useEffect(() => {
    api.get('/api/users/me/workspace-summary')
      .then((res) => {
        setWorkspaceSummary({
          messagesToday: res.data?.messagesToday ?? 0,
          filesShared: res.data?.filesShared ?? 0,
        });
      })
      .catch(() => {});
  }, [latestActivityId]);

  // Keydown listener for hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowGlobalSearch(true);
      }
      if (e.key === 'Escape') {
        searchInputRef.current?.blur();
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredRooms = rooms.filter(r => 
    !r.isDirectMessage &&
    (r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const filteredDMs = rooms.filter(r => 
    r.isDirectMessage &&
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const publicRoomsCount = rooms.filter((r) => !r.isDirectMessage).length;
  const onlineUsersCount = Object.values(presenceUsers).filter((p: any) => p?.status === 'ONLINE').length;

  const stats = [
    { 
      title: 'Total Rooms', 
      value: publicRoomsCount.toString(), 
      subtext: `${rooms.filter((r) => !r.isDirectMessage && (user?.id ? r.members?.includes(user.id) : false)).length} joined by you`, 
      icon: <i className="fa-solid fa-user-group text-accent-purpleLight text-xl"></i>, 
      color: 'bg-accent-purple/10' 
    },
    { 
      title: 'Online Now', 
      value: onlineUsersCount.toString(), 
      subtext: 'Live presence across workspace', 
      icon: (
        <div className="relative flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-green opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-accent-green shadow-[0_0_10px_rgba(72,187,120,0.5)]"></span>
        </div>
      ),
      color: 'bg-accent-green/10' 
    },
    { 
      title: 'Messages (24h)', 
      value: workspaceSummary.messagesToday.toString(), 
      subtext: 'Across your joined rooms', 
      icon: <i className="fa-solid fa-message text-accent-blue text-xl"></i>, 
      color: 'bg-accent-blue/10' 
    },
    { 
      title: 'Files Shared', 
      value: workspaceSummary.filesShared.toString(), 
      subtext: 'Uploaded room attachments', 
      icon: <i className="fa-solid fa-file-lines text-orange-500 text-xl"></i>, 
      color: 'bg-orange-500/10' 
    },
  ];

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  const getActivityBadge = (type: string) => {
    switch (type) {
      case 'ROOM_CREATED':
        return { bg: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30', icon: '✨' };
      case 'ROOM_JOIN':
        return { bg: 'bg-blue-600/20 text-blue-300 border-blue-500/30', icon: '🚪' };
      case 'VOICE_JOIN':
        return { bg: 'bg-teal-600/20 text-teal-300 border-teal-500/30', icon: '🔊' };
      case 'POLL':
        return { bg: 'bg-amber-600/20 text-amber-300 border-amber-500/30', icon: '📊' };
      case 'GAME_TICTACTOE':
        return { bg: 'bg-pink-600/20 text-pink-300 border-pink-500/30', icon: '🎮' };
      case 'REACTION':
        return { bg: 'bg-yellow-600/20 text-yellow-300 border-yellow-500/30', icon: '😊' };
      case 'IMAGE':
      case 'FILE':
      case 'AUDIO':
        return { bg: 'bg-indigo-600/20 text-indigo-300 border-indigo-500/30', icon: '📎' };
      default:
        return { bg: 'bg-accent-purple/20 text-accent-purpleLight border-accent-purple/30', icon: '💬' };
    }
  };

  const recentActivity = activities.map((a) => ({
    id: a.id,
    type: a.type,
    user: a.actorName || 'Member',
    room: a.roomName || 'General',
    roomId: a.roomId,
    action: a.summary,
    time: formatTime(a.createdAt),
    unread: Date.now() - Date.parse(a.createdAt || '') < 120000,
  }));

  const roomColors = [
    'bg-indigo-900/50 text-indigo-400',
    'bg-emerald-900/50 text-emerald-400',
    'bg-fuchsia-900/50 text-fuchsia-400',
    'bg-amber-900/50 text-amber-400',
    'bg-blue-900/50 text-blue-400'
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-bg-main text-text-main font-sans selection:bg-accent-purple selection:text-white">
      
      {/* Sidebar Backdrop for Mobile */}
      {showMobileSidebar && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden cursor-pointer"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Sidebar Layout */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-bg-sidebar border-r border-gray-800 flex flex-col h-full shrink-0 text-left transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 md:flex md:z-0
        ${showMobileSidebar ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight text-white cursor-pointer" onClick={() => navigate('/dashboard')}>
            <SyncStreamLogo className="w-8 h-8" />
            <img src="/name.png" alt="SyncStream" className="h-7 w-32 object-contain shrink-0" />
          </div>
          <button 
            onClick={() => setShowMobileSidebar(false)}
            className="md:hidden p-1 text-text-muted hover:text-white hover:bg-white/10 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-hide py-4 px-3 flex flex-col gap-6">
          <div className="space-y-1">
            <button onClick={() => navigate('/dashboard')} className="w-full flex items-center gap-3 px-3 py-2 bg-gradient-to-r from-accent-purple/20 to-transparent border-l-2 border-accent-purpleLight text-white rounded-r-lg group text-left">
              <img src="/home_logo.png" alt="Home" className="w-5 h-5 object-contain scale-[1.35] transition-all" />
              <span className="font-medium text-base">Home</span>
            </button>
            <button onClick={() => navigate('/rooms')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left">
              <img src="/chat.png" alt="Rooms" className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
              <span className="font-medium text-base">Rooms Feed</span>
            </button>
            <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left">
              <img src="/person_logo.png" alt="Profile" className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
              <span className="font-medium text-base">My Profile</span>
            </button>
            <button onClick={() => navigate('/friends')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left">
              <img src="/friends_logo.png" alt="Friends" className="w-5 h-5 object-contain scale-[1.35] opacity-80 group-hover:opacity-100 transition-all" />
              <span className="font-medium text-base">Friends</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <h3 className="text-[13px] font-semibold text-gray-300/90 uppercase tracking-wider">Rooms List</h3>
              <button onClick={onOpenCreateModal} className="text-text-muted hover:text-white transition-colors p-1 rounded-md hover:bg-bg-hover">
                <i className="fa-solid fa-plus text-xs"></i>
              </button>
            </div>
            <div className="space-y-0.5">
              {filteredRooms.map((r) => {
                const unreadCount = unreadRoomCounts[r.id] || 0;
                const hasMention = notifications.some(n => !n.read && n.referenceId === r.id && n.type === 'MENTION');
                return (
                <button 
                  key={r.id} 
                  onClick={() => openRoomWithAutoJoin(r, user?.id, fetchRooms, navigate)}
                  className="w-full flex items-center justify-between px-3 py-2 text-gray-200 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left"
                >
                  <div className="flex items-center gap-3 truncate">
                    <RoomIcon
                      roomName={r.name}
                      isPrivate={r.isPrivate}
                      isVoiceChannel={r.isVoiceChannel}
                      size="sm"
                      fallbackHashClassName="text-accent-purpleLight font-bold w-4 text-center text-base"
                    />
                    <span className={`text-[15px] truncate ${unreadCount > 0 ? 'text-white font-semibold' : ''}`}>{r.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {hasMention && <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>}
                    {unreadCount > 0 && (
                      <span className="bg-accent-purple text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                </button>
                );
              })}
              {filteredRooms.length === 0 && (
                <div className="px-3 py-2 text-xs text-text-muted italic">No matching rooms</div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <h3 className="text-[13px] font-semibold text-gray-300/90 uppercase tracking-wider">Direct Messages</h3>
            </div>
            <div className="space-y-0.5">
              {filteredDMs.map((r) => {
                const unreadCount = unreadRoomCounts[r.id] || 0;
                const dmName = r.otherUsername || 'Direct Message';
                return (
                <button 
                  key={r.id} 
                  onClick={() => openRoomWithAutoJoin(r, user?.id, fetchRooms, navigate)}
                  className="w-full flex items-center justify-between px-3 py-2 text-gray-200 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left"
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className="w-5 h-5 rounded-full bg-accent-purple/20 flex items-center justify-center text-[10px] text-accent-purpleLight shrink-0 font-bold overflow-hidden">
                      {r.otherUserAvatar && (r.otherUserAvatar.startsWith('http') || r.otherUserAvatar.startsWith('/')) ? (
                        <img src={fileService.resolveAvatarUrl(r.otherUserAvatar)} alt={dmName} className="w-full h-full object-cover" />
                      ) : (
                        r.otherUserAvatar || dmName.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <span className={`text-[15px] truncate ${unreadCount > 0 ? 'text-white font-semibold' : ''}`}>{dmName}</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="bg-accent-purple text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                );
              })}
              {filteredDMs.length === 0 && (
                <div className="px-3 py-2 text-xs text-text-muted italic">No DMs yet</div>
              )}
            </div>
          </div>
        </nav>

        {/* Profile Info block */}
        <div className="p-4 border-t border-obsidian-700 mt-auto flex items-center justify-between cursor-pointer hover:bg-obsidian-700 transition-colors" onClick={() => navigate('/profile')}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full border border-obsidian-600 bg-obsidian-750 flex items-center justify-center text-xl select-none shrink-0 aspect-square">
                {getAvatarForUser(user ? user.username : 'User', presenceUsers)}
              </div>
              <div className="absolute bottom-0 right-0 flex h-3 w-3">
                <span className={`relative inline-flex rounded-full h-3 w-3 border-2 border-obsidian-900 ${
                  user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                  user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                  user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-500' :
                  'bg-green-500'
                }`}></span>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{user ? user.username : 'User'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className={`w-2 h-2 rounded-full ${
                  user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                  user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                  user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-500' :
                  'bg-green-500'
                }`}></div>
                <p className="text-xs text-slate-400">
                  {user && presenceUsers[user.id]?.status
                    ? presenceUsers[user.id].status.charAt(0) + presenceUsers[user.id].status.slice(1).toLowerCase().replace(/_/g, ' ')
                    : 'Online'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('open-settings'));
              }}
              className="text-slate-500 hover:text-white p-1 transition-colors mr-2"
              title="Settings"
            >
              <i className="fa-solid fa-gear"></i>
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                logout();
              }}
              className="text-slate-500 hover:text-red-400 p-1 transition-colors"
              title="Log Out"
            >
              <i className="fa-solid fa-right-from-bracket"></i>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-gray-800 bg-bg-main shrink-0">
          <div className="flex items-center gap-3 flex-1 max-w-3xl">
            <button 
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden p-2 text-[#94a3b8] hover:text-white hover:bg-white/5 rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Open Sidebar"
            >
              <i className="fa-solid fa-bars text-lg"></i>
            </button>
            <div 
              className="relative group w-full cursor-pointer"
              onClick={() => setShowGlobalSearch(true)}
            >
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="fa-solid fa-magnifying-glass text-text-muted group-hover:text-accent-purple transition-colors"></i>
              </div>
              <div className="w-full bg-bg-sidebar border border-gray-800 text-base rounded-lg pl-10 pr-12 py-2 text-text-muted group-hover:border-accent-purple/50 transition-all flex items-center justify-between">
                <span>Search across rooms and messages...</span>
                <div className="flex items-center gap-1 text-xs font-mono text-text-muted bg-bg-card border border-gray-700 px-1.5 py-0.5 rounded">
                  <span>⌘</span><span>K</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-5 ml-8">
            <NotificationBell />
            <button 
              className="text-text-muted hover:text-white transition-colors cursor-pointer" 
              onClick={() => addToast("Dashboard Help: You can view total active rooms, online member list, send new invites, or join rooms from the active feed.", 'info')}
            >
              <i className="fa-regular fa-circle-question text-base"></i>
            </button>
            
            <div className="flex items-center gap-3 pl-4 border-l border-gray-800 cursor-pointer group" onClick={() => navigate('/profile')}>
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full border border-obsidian-600 bg-obsidian-750 flex items-center justify-center text-xl select-none shrink-0 aspect-square">
                  {getAvatarForUser(user ? user.username : 'User', presenceUsers)}
                </div>
                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-obsidian-900 ${
                  user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                  user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                  user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-500' :
                  'bg-green-500'
                }`} />
              </div>
              <div className="text-left hidden md:block">
                <div className="text-sm font-semibold text-white truncate group-hover:text-[#A78BFA] transition-colors">
                  {user ? user.username : 'User'}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                    user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                    user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-500' :
                    'bg-green-500'
                  }`}></div>
                  <div className={`text-xs truncate ${
                    user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'text-status-offline' :
                    user && presenceUsers[user.id]?.status === 'AWAY' ? 'text-status-away' :
                    user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'text-red-400' :
                    'text-slate-400'
                  }`}>
                    {user && presenceUsers[user.id]?.customStatusText 
                      ? presenceUsers[user.id].customStatusText 
                      : (user && presenceUsers[user.id]?.status ? 
                          presenceUsers[user.id].status.charAt(0) + presenceUsers[user.id].status.slice(1).toLowerCase().replace(/_/g, ' ') 
                          : 'Online')}
                  </div>
                </div>
              </div>
              <i className="fa-solid fa-chevron-down text-[10px] text-text-muted group-hover:text-white transition-colors"></i>
            </div>
          </div>
        </header>

        {/* Scrollable Dashboard Panel */}
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-6 py-5 lg:px-7 lg:py-6 custom-scrollbar text-left">
          <div className="w-full flex-1 min-h-0 flex flex-col gap-6">
            
            {/* Welcome Row */}
            <div className="flex items-end justify-between gap-4 shrink-0 animate-fade-in-up">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold mb-1.5 flex items-center gap-2">Welcome back, {user ? user.username : 'Alex'}! <span className="text-3xl animate-waving-hand origin-bottom-right">👋</span></h1>
                <p className="text-text-muted text-base">Here's what's happening in your workspace today.</p>
              </div>
              <button 
                onClick={onOpenCreateModal}
                className="px-5 py-2.5 bg-accent-purpleLight hover:bg-accent-purple text-white rounded-lg text-base font-medium transition-all flex items-center gap-2 shadow-lg shadow-accent-purple/20 shrink-0 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
              >
                <i className="fa-solid fa-plus text-xs"></i> Create Room
              </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 shrink-0 animate-fade-in-up animation-delay-100">
              {stats.map((stat, i) => (
                <div key={i} className="bg-bg-card border border-gray-800 rounded-xl p-5 flex items-start gap-4 hover:border-accent-purple/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 hover:shadow-lg hover:shadow-accent-purple/5 cursor-pointer">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${stat.color} transition-transform duration-300 group-hover:scale-110`}>
                    {stat.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base text-text-muted mb-1">{stat.title}</p>
                    <h3 className="text-2xl font-bold mb-1">{stat.value}</h3>
                    <p className="text-sm text-accent-green font-medium flex items-center gap-1">
                      {stat.subtext}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* 2 Column Details Section */}
            <div className="flex-1 min-h-[420px] grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in-up animation-delay-200">
              
              {/* Recent Activity */}
              <div className="lg:col-span-8 bg-bg-card border border-gray-800 rounded-xl flex flex-col min-h-0">
                <div className="p-5 border-b border-gray-800 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-semibold text-lg">Recent Activity</h2>
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      connectionStatus === 'CONNECTED'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : 'bg-gray-500/10 text-gray-400 border-gray-600/30'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${connectionStatus === 'CONNECTED' ? 'bg-emerald-400 animate-pulse' : 'bg-gray-400'}`}></span>
                      {connectionStatus === 'CONNECTED' ? 'Live' : 'Syncing'}
                    </span>
                  </div>
                  <button 
                    onClick={() => navigate('/profile')}
                    className="text-sm text-accent-purpleLight hover:text-accent-purple transition-colors cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                  {recentActivity.map((act) => {
                    const badge = getActivityBadge(act.type);
                    return (
                      <div 
                        key={act.id} 
                        onClick={() => {
                          const targetRoom = act.roomId
                            ? rooms.find(r => r.id === act.roomId)
                            : rooms.find(r => r.name.toLowerCase() === act.room.toLowerCase());
                          if (targetRoom) {
                            openRoomWithAutoJoin(targetRoom, user?.id, fetchRooms, navigate);
                          } else {
                            navigate('/rooms');
                          }
                        }}
                        className="flex gap-4 p-3 hover:bg-bg-hover rounded-lg transition-colors group cursor-pointer hover:translate-x-1 transition-transform"
                      >
                        <div className={`w-10 h-10 rounded-full border flex items-center justify-center text-base shrink-0 group-hover:scale-105 transition-transform aspect-square ${badge.bg}`}>
                          {badge.icon}
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-sm font-medium truncate">
                              {act.user} <span className="text-text-muted font-normal mx-1">in</span> <span className="text-accent-purpleLight font-semibold">#{act.room}</span>
                            </p>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs text-text-muted group-hover:text-gray-300">{act.time}</span>
                              {act.unread && <div className="w-2 h-2 bg-accent-blue rounded-full"></div>}
                            </div>
                          </div>
                          <p className="text-sm text-text-muted truncate">{act.action}</p>
                        </div>
                      </div>
                    );
                  })}
                  {recentActivity.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12 text-text-muted">
                      <i className="fa-regular fa-bell text-3xl mb-3 text-gray-600"></i>
                      <p className="text-sm font-medium text-gray-300">No recent workspace activity yet</p>
                      <p className="text-xs text-text-muted mt-1">Messages, room joins, polls, and games will appear here in real time.</p>
                    </div>
                  )}
                </div>
                <div className="p-3 border-t border-gray-800 shrink-0">
                  <button 
                    onClick={loadMoreActivities}
                    disabled={!hasMoreActivities || loadingMoreActivities}
                    className="w-full py-2.5 text-sm font-medium text-accent-purpleLight hover:text-white hover:bg-bg-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default"
                  >
                    {loadingMoreActivities ? 'Loading...' : hasMoreActivities ? 'Load more' : 'All caught up'}
                  </button>
                </div>
              </div>

              {/* Right panel: shortcuts and status */}
              <div className="lg:col-span-4 flex flex-col gap-6 min-h-0">
                
                {/* Your Rooms list */}
                <div className="bg-bg-card border border-gray-800 rounded-xl flex flex-col flex-1 min-h-0">
                  <div className="p-5 border-b border-gray-800 flex items-center justify-between shrink-0">
                    <h2 className="font-semibold text-lg">Your Rooms</h2>
                    <button onClick={() => navigate('/rooms')} className="text-sm text-accent-purpleLight hover:text-accent-purple transition-colors cursor-pointer">View all</button>
                  </div>
                  <div className="flex-grow overflow-y-auto p-3 space-y-1 scrollbar-thin">
                    {filteredRooms.slice(0, 8).map((room, idx) => {
                      const colorClass = roomColors[idx % roomColors.length];
                      return (
                        <div 
                          key={room.id}
                          onClick={() => openRoomWithAutoJoin(room, user?.id, fetchRooms, navigate)}
                          className="flex items-center gap-3 p-3 hover:bg-bg-hover rounded-lg transition-all group cursor-pointer hover:translate-x-1 hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${colorClass} group-hover:rotate-6 transition-transform`}>
                            <RoomIcon
                              roomName={room.name}
                              isPrivate={room.isPrivate}
                              isVoiceChannel={room.isVoiceChannel}
                              size="md"
                              fallbackHashClassName="text-sm font-bold"
                            />
                          </div>
                          <div className="flex-grow min-w-0">
                            <p className="font-semibold text-sm truncate group-hover:text-white">{room.name}</p>
                            <p className="text-xs text-text-muted truncate">{room.description || 'Join conversations'}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs text-text-muted flex items-center gap-1">
                              <i className="fa-regular fa-user text-[10px]"></i> {getRoomMemberCount(room)}
                            </span>
                            <div className="relative flex h-1.5 w-1.5 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-green opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent-green shadow-[0_0_8px_rgba(72,187,120,0.4)]"></span>
                              </div>
                          </div>
                        </div>
                      );
                    })}
                    {filteredRooms.length === 0 && (
                      <div className="text-center py-12 text-xs text-text-muted italic">No matching rooms</div>
                    )}
                  </div>
                </div>

                {/* Online stack */}
                <div className="bg-bg-card border border-gray-800 rounded-xl shrink-0 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-lg">Online Members</h2>
                    <button 
                      onClick={() => addToast(`Online Members (${rooms.length * 3 + 5}): Sarah Wilson, David Brown, Emily Davis, Michael Chen, Lisa Anderson, and ${rooms.length * 3} others.`, 'info')}
                      className="text-sm text-accent-purpleLight hover:text-accent-purple transition-colors cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="flex items-center -space-x-2">
                    {['Sarah Wilson', 'David Brown', 'Emily Davis', 'Michael Chen', 'Lisa Anderson'].map((name, i) => (
                      <div key={i} className="w-10 h-10 rounded-full border-2 border-bg-card bg-[#252d41] flex items-center justify-center text-xl relative group cursor-pointer hover:scale-110 hover:z-30 transition-transform select-none shrink-0 aspect-square" title={name}>
                        {getAvatarForUser(name)}
                        <div className="absolute bottom-0 right-0 flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-green opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent-green border-2 border-bg-card"></span>
                        </div>
                      </div>
                    ))}
                    <div className="w-10 h-10 rounded-full border-2 border-bg-card bg-bg-sidebar flex items-center justify-center text-xs font-medium text-text-muted relative z-10 ml-2 shrink-0 aspect-square">
                      +{rooms.length * 3}
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Tip Banner */}
            {showTip && (
              <div className="bg-bg-card border border-gray-800 rounded-lg p-3 flex items-center justify-between text-sm shrink-0">
                <div className="flex items-center gap-3">
                  <i className="fa-regular fa-lightbulb text-accent-purpleLight"></i>
                  <p>
                    <span className="font-semibold">Tip:</span> Use 
                    <span className="bg-bg-sidebar border border-gray-700 px-1.5 py-0.5 rounded text-xs mx-1 font-mono">⌘ K</span> 
                    to quickly search across rooms, messages, and members.
                  </p>
                </div>
                <button 
                  onClick={() => setShowTip(false)}
                  className="text-text-muted hover:text-white transition-colors p-1"
                >
                  ✕
                </button>
              </div>
            )}

          </div>
        </div>

      </main>

      <GlobalSearchModal 
        isOpen={showGlobalSearch} 
        onClose={() => setShowGlobalSearch(false)} 
      />
    </div>
  );
};

export default DashboardPage;

