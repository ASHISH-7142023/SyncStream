import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getAvatarForUser, getAvatarsForGender } from '../utils/avatarHelper';
import api from '../services/api';
import { fileService } from '../services/fileService';
import { openRoomWithAutoJoin, type RoomSummary } from '../utils/roomHelper';
import RoomIcon from '../components/ui/RoomIcon';
import UserAvatar from '../components/ui/UserAvatar';
import AvatarPickerModal from '../components/modals/AvatarPickerModal';
import { AvatarCircles } from '../components/ui/avatar-circles';
import { useNotification } from '../context/NotificationContext';

type Room = RoomSummary;

/**
 * Profile settings page for managing user avatars and themes.
 */
const ProfilePage: React.FC = () => {
  const { user, logout, updateProfile, updateSettings, refreshUser } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const { activities, hasMoreActivities, loadingMoreActivities, loadMoreActivities } = useNotification();
  const { rooms, fetchRooms, onOpenCreateModal } = useOutletContext<{ 
    rooms: Room[]; 
    fetchRooms?: () => Promise<void>;
    onOpenCreateModal: () => void;
  }>();

  const [stats, setStats] = useState({
    roomsCount: rooms ? rooms.length : 0,
    messagesCount: 0,
    threadsCount: 0,
    mentionsCount: 0,
    reactionsCount: 0,
    bookmarksCount: 0,
  });
  const [roomMessageCounts, setRoomMessageCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      try {
        const res = await api.get('/api/users/me/stats');
        if (active && res.data) {
          setStats({
            roomsCount: res.data.roomsCount ?? (rooms ? rooms.length : 0),
            messagesCount: res.data.messagesCount ?? 0,
            threadsCount: res.data.threadsCount ?? 0,
            mentionsCount: res.data.mentionsCount ?? 0,
            reactionsCount: res.data.reactionsCount ?? 0,
            bookmarksCount: res.data.bookmarksCount ?? 0,
          });
        }
      } catch {
        // Fallback to local room count when offline
      }
    };
    if (user?.id) {
      fetchStats();
      api.get('/api/users/me/workspace-summary')
        .then((res) => setRoomMessageCounts(res.data?.roomMessageCounts || {}))
        .catch(() => {});
    }
    return () => { active = false; };
  }, [user?.id, rooms]);

  const roomsCount = stats.roomsCount;
  const messagesCount = stats.messagesCount;
  const threadsCount = stats.threadsCount;
  const mentionsCount = stats.mentionsCount;
  const reactionsCount = stats.reactionsCount;
  const bookmarksCount = stats.bookmarksCount;

  const profileCompletionItems = [
    { label: 'Add profile picture', done: !!user?.avatar },
    { label: 'Set your display name', done: !!user?.displayName },
    { label: 'Add about you', done: Boolean(user?.bio?.trim()) },
    { label: 'Verify your email', done: !!user?.email },
    { label: 'Join a room', done: roomsCount > 0 },
  ];
  const completedProfileItems = profileCompletionItems.filter(item => item.done).length;
  const profileCompletionPercentage = Math.round((completedProfileItems / profileCompletionItems.length) * 100);
  const profileStrokeDashoffset = 251.2 - (251.2 * profileCompletionPercentage) / 100;
  const [activeTab, setActiveTab] = useState<'Overview' | 'Activity' | 'Rooms' | 'Preferences' | 'Security'>('Overview');
  const [showAllBadges, setShowAllBadges] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [bio, setBio] = useState(user?.bio || '');
  const [title, setTitle] = useState(user?.title || '');
  const [location, setLocation] = useState(user?.location || '');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [tempBio, setTempBio] = useState(user?.bio || '');
  const [tempTitle, setTempTitle] = useState(user?.title || '');
  const [tempLocation, setTempLocation] = useState(user?.location || '');
  const formatLocalTime = () =>
    new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date());

  const [localTimeLabel, setLocalTimeLabel] = useState(formatLocalTime);

  useEffect(() => {
    const interval = setInterval(() => {
      setLocalTimeLabel(formatLocalTime());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setBio(user?.bio || '');
    setTempBio(user?.bio || '');
    setTitle(user?.title || '');
    setTempTitle(user?.title || '');
    setLocation(user?.location || '');
    setTempLocation(user?.location || '');
  }, [user?.bio, user?.title, user?.location]);

  const joinedLabel = user?.createdAt
    ? `Joined ${new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(user.createdAt))}`
    : 'Recently joined';

  const [statusEmoji, setStatusEmoji] = useState(user?.statusEmoji || '💭');
  const [customStatusText, setCustomStatusText] = useState(user?.customStatusText || '');
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [userBadges, setUserBadges] = useState<string[]>(user?.badges || []);

  const handleSaveBio = async () => {
    try {
      await updateProfile({ bio: tempBio, title: tempTitle, location: tempLocation });
      setBio(tempBio);
      setTitle(tempTitle);
      setLocation(tempLocation);
      setIsEditingBio(false);
      addToast('Profile details updated successfully!', 'success');
    } catch {
      addToast('Failed to update profile details', 'error');
    }
  };

  const handleSaveStatus = async () => {
    try {
      await updateProfile({ statusEmoji, customStatusText, badges: userBadges });
      setIsEditingStatus(false);
      addToast('Status and badges updated!', 'success');
    } catch {
      addToast('Failed to update status', 'error');
    }
  };

  const [theme, setTheme] = useState(localStorage.getItem('app-theme') || 'default');

  const [gender, setGender] = useState(user?.gender || localStorage.getItem('user-gender') || 'male');
  const [selectedAvatar, setSelectedAvatar] = useState(
    user?.avatar || localStorage.getItem('user-avatar') || getAvatarForUser(user?.username || 'User')
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const handleGenderChange = async (newGender: string) => {
    setGender(newGender);
    localStorage.setItem('user-gender', newGender);
    const pool = getAvatarsForGender(newGender);
    const defAv = pool[0]?.emoji || getAvatarForUser(user?.username || 'User');
    setSelectedAvatar(defAv);
    localStorage.setItem('user-avatar', defAv);

    try {
      await updateProfile({ gender: newGender, avatar: defAv });
    } catch (e) {
      console.error('Failed to update gender on backend', e);
    }
  };

  const handleAvatarChange = async (newAvatar: string, newDisplayName?: string) => {
    setSelectedAvatar(newAvatar);
    localStorage.setItem('user-avatar', newAvatar);

    try {
      await updateProfile({
        avatar: newAvatar,
        ...(newDisplayName ? { displayName: newDisplayName } : {}),
      });
      await refreshUser();
      addToast('Profile avatar updated!', 'success');
    } catch (e) {
      console.error('Failed to update avatar on backend', e);
      addToast('Failed to save avatar', 'error');
    }
  };

  const handleThemeChange = async (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('app-theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    try {
      await updateSettings(newTheme);
    } catch (e) {
      console.error('Failed to update theme on backend', e);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      addToast('Uploading avatar...', 'info');
      const response = await fileService.uploadFile(file);
      const storedPath = fileService.getStoredFilePath(response.fileId);
      await handleAvatarChange(storedPath);
      addToast('Avatar updated!', 'success');
    } catch (err) {
      console.error('Failed to upload file', err);
      addToast('Failed to upload avatar', 'error');
    }
  };

  const [is2faEnabled, setIs2faEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [twoFactorSetupSecret, setTwoFactorSetupSecret] = useState<string | null>(null);
  const [twoFactorSetupUri, setTwoFactorSetupUri] = useState<string | null>(null);
  const [twoFactorVerifyCode, setTwoFactorVerifyCode] = useState('');
  const [twoFactorDisablePassword, setTwoFactorDisablePassword] = useState('');
  const [showDisable2faPrompt, setShowDisable2faPrompt] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notificationsEnabled !== false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (user) {
      setIs2faEnabled(Boolean(user.twoFactorEnabled));
      setNotificationsEnabled(user.notificationsEnabled !== false);
    }
  }, [user]);

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword) {
      addToast('Please fill in both current and new password fields.', 'error');
      return;
    }
    if (newPassword.length < 8) {
      addToast('New password must be at least 8 characters.', 'error');
      return;
    }
    try {
      const res = await api.put('/api/auth/password', { currentPassword, newPassword });
      addToast(res.data?.message || 'Password updated successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      addToast(err?.response?.data?.message || 'Failed to update password.', 'error');
    }
  };

    const topRoomColors = [
      'bg-green-500/10 text-green-500',
      'bg-orange-500/10 text-orange-500',
      'bg-pink-500/10 text-pink-500',
      'bg-indigo-500/10 text-indigo-500',
      'bg-blue-500/10 text-blue-500'
    ];

    const topRooms = [...rooms]
      .filter((room) => !room.isDirectMessage)
      .sort((a, b) => (roomMessageCounts[b.id] ?? 0) - (roomMessageCounts[a.id] ?? 0))
      .slice(0, 5)
      .map((room, idx) => {
        const msgCount = roomMessageCounts[room.id] ?? 0;
        return {
          id: room.id,
          name: room.name,
          isPrivate: room.isPrivate,
          isVoiceChannel: room.isVoiceChannel,
          count: `${msgCount} ${msgCount === 1 ? 'message' : 'messages'}`,
          color: topRoomColors[idx % topRoomColors.length]
        };
      });

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  const recentActivity = activities.slice(0, 15).map((a) => {
    let type = 'chat';
    if (a.type === 'ROOM_JOIN' || a.type === 'VOICE_JOIN') type = 'join';
    else if (a.type === 'ROOM_CREATED') type = 'create';

    return {
      id: a.id,
      text: `${a.actorName || 'Member'} in #${a.roomName || 'General'}`,
      time: formatTime(a.createdAt),
      desc: a.summary,
      type,
    };
  });

  return (
    <div className="h-screen flex overflow-hidden font-sans bg-obsidian-900 text-white selection:bg-purple-600 selection:text-white">
      
      {/* Sidebar Backdrop for Mobile */}
      {showMobileSidebar && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden cursor-pointer"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-obsidian-900 border-r border-obsidian-700 flex flex-col h-full shrink-0 text-left transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 md:flex md:z-0
        ${showMobileSidebar ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-obsidian-700">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/dashboard')}>
            <img src="/person_logo.png" alt="Logo" className="w-8 h-8 object-contain" />
            <img src="/name.png" alt="SyncStream" className="h-7 w-32 object-contain shrink-0" />
          </div>
          <button 
            onClick={() => setShowMobileSidebar(false)}
            className="md:hidden p-1 text-slate-400 hover:text-white hover:bg-white/10 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-8 scrollbar-hide">
          <div className="space-y-1.5">
            <button onClick={() => navigate('/dashboard')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left">
              <img src="/home_logo.png" alt="Home" className="w-5 h-5 object-contain scale-[1.35] opacity-80 group-hover:opacity-100 transition-all" />
              <span className="font-medium text-base">Home</span>
            </button>
            <button onClick={() => navigate('/rooms')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-obsidian-700 rounded-md group transition-colors text-left">
              <img src="/chat.png" alt="Rooms" className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
              <span className="font-medium text-base">Rooms Feed</span>
            </button>
            <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-3 px-3 py-2 bg-[#6b46c1]/20 border-l-2 border-[#8b5cf6] text-white rounded-r-lg group text-left">
              <img src="/person_logo.png" alt="Profile" className="w-5 h-5 object-contain" />
              <span className="font-medium text-base">My Profile</span>
            </button>
            <button onClick={() => navigate('/friends')} className="w-full flex items-center gap-3 px-3 py-2 text-gray-300 hover:text-white hover:bg-bg-hover rounded-lg transition-colors group text-left">
              <img src="/friends_logo.png" alt="Friends" className="w-5 h-5 object-contain scale-[1.35] opacity-80 group-hover:opacity-100 transition-all" />
              <span className="font-medium text-base">Friends</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <span className="text-[13px] font-semibold text-gray-300/90 uppercase tracking-wider">Rooms List</span>
              <button onClick={onOpenCreateModal} className="text-slate-400 hover:text-white"><i className="fa-solid fa-plus"></i></button>
            </div>
            <div className="space-y-1">
              {rooms.map((r) => (
                <button 
                  key={r.id} 
                  onClick={() => openRoomWithAutoJoin(r, user?.id, fetchRooms, navigate)}
                  className="w-full flex items-center gap-3 px-3 py-2 text-gray-200 hover:text-white hover:bg-obsidian-700 rounded-md group transition-colors text-left"
                >
                  <RoomIcon
                    roomName={r.name}
                    isPrivate={r.isPrivate}
                    isVoiceChannel={r.isVoiceChannel}
                    size="sm"
                    fallbackHashClassName="text-slate-400 text-lg"
                  />
                  <span className="font-medium text-[15px] truncate">{r.name}</span>
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Profile Footer */}
        <div className="p-4 border-t border-obsidian-700 mt-auto flex items-center justify-between cursor-pointer hover:bg-obsidian-700 transition-colors" onClick={() => navigate('/profile')}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <UserAvatar
                username={user ? user.username : 'Alex Johnson'}
                avatar={selectedAvatar}
                className="w-10 h-10 border border-obsidian-600 bg-obsidian-750"
              />
              <div className="absolute bottom-0 right-0 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-obsidian-900"></span>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{user ? user.username : 'Alex Johnson'}</p>
              <div className="flex items-center gap-1.5">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </div>
                <p className="text-xs text-slate-400">Online</p>
              </div>
            </div>
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              logout();
            }}
            className="text-slate-500 hover:text-red-400 p-1"
          >
            <i className="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full bg-obsidian-800 overflow-hidden relative text-left">
        
        {/* Top Header Bar */}
        <header className="h-16 border-b border-obsidian-700 bg-obsidian-900/50 backdrop-blur-md flex items-center justify-between px-6 flex-shrink-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button 
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Open Sidebar"
            >
              <i className="fa-solid fa-bars text-lg"></i>
            </button>
            <div className="relative group w-full">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-purple-400 transition-colors"></i>
              <input className="w-full bg-obsidian-700 border border-obsidian-600 rounded-lg pl-10 pr-12 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all" placeholder="Search rooms, messages, or users..." type="text"/>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1">
                <kbd className="px-2 py-0.5 bg-obsidian-600 border border-obsidian-500 rounded text-[10px] text-slate-400 font-mono hidden sm:inline-block">⌘ K</kbd>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-5 ml-4">
            <button className="relative text-slate-400 hover:text-white transition-colors">
              <i className="fa-regular fa-bell text-lg"></i>
              <span className="absolute -top-1.5 -right-1.5 bg-purple-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-obsidian-900">3</span>
            </button>
            <button className="text-slate-400 hover:text-white transition-colors">
              <i className="fa-regular fa-circle-question text-lg"></i>
            </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8 scrollbar-hide">
          
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex text-sm text-slate-400 mb-6">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
              <li className="inline-flex items-center">
                <span className="hover:text-white transition-colors cursor-pointer" onClick={() => navigate('/dashboard')}>Profile</span>
              </li>
              <li>
                <div className="flex items-center">
                  <i className="fa-solid fa-chevron-right text-[10px] mx-2"></i>
                  <span className="text-purple-400 font-medium">Overview</span>
                </div>
              </li>
            </ol>
          </nav>

          {/* Main Grid Layout */}
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 w-full">
            
            {/* Center/Left Content (Span 3 on XL) */}
            <div className="xl:col-span-3 space-y-6">
              
              {/* Profile Header Hero */}
              <section className="rounded-2xl profile-bg border border-obsidian-600 p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl mix-blend-screen pointer-events-none"></div>
                <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  
                  {/* User Info */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 w-full">
                    {/* Avatar */}
                    <div
                      className="relative flex-shrink-0 group cursor-pointer"
                      onClick={() => setShowAvatarPicker(true)}
                      title="Change avatar & accent color"
                    >
                      <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-br from-purple-500 to-obsidian-800 flex items-center justify-center">
                        <UserAvatar
                          username={user ? user.username : 'Alex Johnson'}
                          avatar={selectedAvatar}
                          className="w-full h-full border-4 border-obsidian-800 bg-obsidian-750"
                        />
                      </div>
                      <div className="absolute inset-1 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-xs font-semibold text-white gap-1">
                        <i className="fa-solid fa-palette text-sm"></i>
                        <span>Change</span>
                      </div>
                      <div className="absolute bottom-2 right-2 w-5 h-5 sm:w-6 sm:h-6 bg-green-500 border-4 border-obsidian-800 rounded-full"></div>
                    </div>
                    {/* Details */}
                    <div className="flex-1 text-center sm:text-left">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-2">
                        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{user ? user.username : 'Alex Johnson'}</h1>
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                          <button 
                            onClick={() => setShowAvatarPicker(true)}
                            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
                          >
                            <i className="fa-solid fa-face-smile text-[11px]"></i> Change Avatar
                          </button>
                          <button 
                            onClick={() => setIsEditingBio(!isEditingBio)}
                            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 text-xs font-medium rounded-lg border border-purple-500/30 transition-colors cursor-pointer"
                          >
                            <i className="fa-solid fa-pen text-[10px]"></i> Edit Profile
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-center sm:justify-start gap-2 text-[#94a3b8] mb-3">
                        <span className="text-sm">@{user ? user.username.toLowerCase() : 'alexjohnson'}</span>
                        <button 
                          className="text-slate-500 hover:text-white transition-colors cursor-pointer p-0.5" 
                          title="Copy Username" 
                          onClick={() => navigator.clipboard.writeText(user ? `@${user.username.toLowerCase()}` : '@alexjohnson')}
                        >
                          <i className="fa-regular fa-copy text-xs"></i>
                        </button>
                      </div>
                      <p className="text-slate-300 font-medium mb-1">{title || 'SyncStream Member'}</p>
                      <p className="text-slate-400 text-sm mb-4">{customStatusText ? `${statusEmoji} ${customStatusText}` : (bio || 'No bio added yet.')}</p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <i className="fa-regular fa-calendar"></i>
                          <span>{joinedLabel}</span>
                        </div>
                        <span className="hidden sm:inline">•</span>
                        <div className="flex items-center gap-1.5">
                          <i className="fa-regular fa-clock"></i>
                          <span>{localTimeLabel}</span>
                        </div>
                        <span className="hidden sm:inline">•</span>
                        <div className="flex items-center gap-1.5">
                          <i className="fa-solid fa-location-dot"></i>
                          <span>{location || 'Remote'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats Summary Grid */}
                  <div className="grid grid-cols-3 gap-x-6 gap-y-4 pt-6 md:pt-0 border-t md:border-t-0 md:border-l border-obsidian-600/50 md:pl-8 w-full md:w-auto shrink-0 select-none">
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{roomsCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Rooms</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{messagesCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Messages</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{threadsCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Threads</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{mentionsCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Mentions</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{reactionsCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Reactions</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white mb-0.5">{bookmarksCount}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Bookmarks</p>
                    </div>
                  </div>
                </div>

                {/* Profile Navigation Tabs */}
                <div className="mt-8 border-b border-obsidian-600 flex overflow-x-auto scrollbar-hide">
                  {(['Overview', 'Activity', 'Rooms', 'Preferences', 'Security'] as const).map((tab) => (
                    <button 
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
                        activeTab === tab 
                          ? 'text-purple-400 border-purple-500' 
                          : 'text-slate-400 border-transparent hover:text-slate-200'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </section>

              {/* Tab Content Switching */}
              {activeTab === 'Overview' && (
                <div className="animate-fade-in-up space-y-6">
                  {/* Grid sections */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    
                    {/* About me */}
                    <div className="space-y-6">
                      <section className="glass-panel rounded-2xl p-6">
                        <h3 className="text-base font-semibold text-white mb-4">About Me</h3>
                        {isEditingBio ? (
                          <div className="space-y-3">
                            <div>
                              <label className="text-xs font-semibold text-slate-400 mb-1 block">Title / Role</label>
                              <input
                                type="text"
                                value={tempTitle}
                                onChange={(e) => setTempTitle(e.target.value)}
                                placeholder="e.g., Full Stack Developer"
                                className="w-full bg-obsidian-900 border border-obsidian-750 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-slate-400 mb-1 block">Location</label>
                              <input
                                type="text"
                                value={tempLocation}
                                onChange={(e) => setTempLocation(e.target.value)}
                                placeholder="e.g., Bengaluru, India"
                                className="w-full bg-obsidian-900 border border-obsidian-750 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-slate-400 mb-1 block">About / Bio</label>
                              <textarea 
                                value={tempBio}
                                onChange={(e) => setTempBio(e.target.value)}
                                placeholder="Tell others a bit about yourself..."
                                className="w-full bg-obsidian-900 border border-obsidian-750 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-purple-500 resize-none outline-none"
                                rows={3}
                              />
                            </div>
                            <div className="flex gap-2">
                              <button onClick={handleSaveBio} className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded cursor-pointer transition-colors">Save</button>
                              <button onClick={() => setIsEditingBio(false)} className="px-3 py-1.5 bg-transparent border border-obsidian-600 text-slate-300 text-xs font-semibold rounded cursor-pointer">Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm text-slate-400 leading-relaxed mb-5">{bio || 'No bio added yet. Click Edit About to customize your bio, title, and location.'}</p>
                            <button onClick={() => setIsEditingBio(true)} className="px-4 py-2 bg-obsidian-700 hover:bg-obsidian-600 text-slate-300 text-xs font-medium rounded-lg border border-obsidian-600 transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer">
                              Edit About
                            </button>
                          </>
                        )}
                      </section>

                      {/* Status & Badges */}
                      <section className="glass-panel rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-base font-semibold text-white">Status & Badges</h3>
                          {!isEditingStatus && (
                            <button onClick={() => setIsEditingStatus(true)} className="text-xs font-medium text-purple-400 hover:text-purple-300 cursor-pointer">Edit Status</button>
                          )}
                        </div>
                        
                        {isEditingStatus ? (
                          <div className="space-y-4">
                            <div>
                              <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Current Status</label>
                              <div className="flex gap-2">
                                <select 
                                  value={statusEmoji} 
                                  onChange={(e) => setStatusEmoji(e.target.value)}
                                  className="bg-obsidian-900 border border-obsidian-750 text-white rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-purple-500 w-16 text-center cursor-pointer"
                                >
                                  <option value="💭">💭</option>
                                  <option value="🌴">🌴</option>
                                  <option value="🤒">🤒</option>
                                  <option value="🎧">🎧</option>
                                  <option value="🎮">🎮</option>
                                  <option value="🚀">🚀</option>
                                </select>
                                <input 
                                  type="text"
                                  value={customStatusText}
                                  onChange={(e) => setCustomStatusText(e.target.value)}
                                  placeholder="What's on your mind?"
                                  className="flex-1 bg-obsidian-900 border border-obsidian-750 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
                                />
                              </div>
                            </div>
                            
                            <div>
                              <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Equip Badges</label>
                              <div className="flex flex-wrap gap-2">
                                {['Developer', 'Moderator', 'VIP', 'Early Adopter', 'Bug Hunter'].map(badge => (
                                  <label key={badge} className="flex items-center gap-2 cursor-pointer bg-obsidian-800 px-3 py-1.5 rounded-full text-xs font-medium border border-transparent hover:border-purple-500/30 transition-colors">
                                    <input 
                                      type="checkbox" 
                                      checked={userBadges.includes(badge)}
                                      onChange={(e) => {
                                        if (e.target.checked) setUserBadges([...userBadges, badge]);
                                        else setUserBadges(userBadges.filter(b => b !== badge));
                                      }}
                                      className="accent-purple-500"
                                    />
                                    {badge}
                                  </label>
                                ))}
                              </div>
                            </div>

                            <div className="flex gap-2 pt-2">
                              <button onClick={handleSaveStatus} className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded cursor-pointer transition-colors">Save</button>
                              <button onClick={() => setIsEditingStatus(false)} className="px-3 py-1.5 bg-transparent border border-obsidian-600 text-slate-300 text-xs font-semibold rounded cursor-pointer">Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-5">
                            {/* Display Status */}
                            <div className="flex items-center gap-3 bg-obsidian-800/50 p-3 rounded-xl border border-obsidian-700">
                              <div className="w-10 h-10 rounded-lg bg-obsidian-700 flex items-center justify-center text-xl shadow-inner">
                                {user?.statusEmoji || '💭'}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-medium text-slate-200">Current Status</span>
                                <span className="text-xs text-slate-400">{user?.customStatusText || "No status set"}</span>
                              </div>
                            </div>
                            
                            {/* Display Badges */}
                            <div>
                              <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Equipped Badges</h4>
                              <div className="flex flex-wrap gap-2">
                                {user?.badges && user.badges.length > 0 ? user.badges.map(badge => (
                                  <div key={badge} className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-300 border border-purple-500/30 shadow-sm flex items-center gap-1.5">
                                    {badge === 'Developer' ? '💻' : badge === 'Moderator' ? '🛡️' : badge === 'VIP' ? '💎' : '⭐'} {badge}
                                  </div>
                                )) : (
                                  <span className="text-xs text-slate-500 italic">No badges equipped.</span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </section>
                    </div>

                    {/* Right grid column */}
                    <div className="space-y-6">
                      {/* Top Rooms */}
                      <section className="glass-panel rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-5">
                          <h3 className="text-base font-semibold text-white">Top Rooms</h3>
                          <button onClick={() => setActiveTab('Rooms')} className="text-xs font-medium text-purple-400 hover:text-purple-300 cursor-pointer">View all</button>
                        </div>
                        <div className="space-y-3">
                          {topRooms.map((room, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-obsidian-800/50 border border-transparent hover:border-obsidian-600 transition-all hover:scale-[1.02] active:scale-[0.98] group cursor-pointer" onClick={() => setActiveTab('Rooms')}>
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded bg-purple-500/10 text-purple-400 flex items-center justify-center text-sm font-bold">
                                  <RoomIcon
                                    roomName={room.name}
                                    isPrivate={room.isPrivate}
                                    isVoiceChannel={room.isVoiceChannel}
                                    size="sm"
                                    fallbackHashClassName="text-sm font-bold"
                                  />
                                </div>
                                <span className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">{room.name}</span>
                              </div>
                              <span className="text-xs text-slate-500">{room.count}</span>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                  </div>

                  {/* Recent Activity */}
                  <section className="glass-panel rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-semibold text-white">Recent Activity</h3>
                      <button onClick={() => setActiveTab('Activity')} className="text-xs font-medium text-purple-400 hover:text-purple-300 cursor-pointer">View all</button>
                    </div>
                    <div className="space-y-6">
                      {recentActivity.slice(0, 6).map((act) => (
                        <div key={act.id} className="flex gap-4 hover:translate-x-1 transition-transform cursor-pointer">
                          <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center flex-shrink-0 mt-1 text-purple-400 text-lg">
                            {act.type === 'chat' ? '💬' : act.type === 'join' ? '🚪' : '➕'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                              <p className="text-sm text-slate-300">
                                {act.text}
                              </p>
                              <span className="text-xs text-slate-500 whitespace-nowrap">{act.time}</span>
                            </div>
                            {act.desc && <p className="text-sm text-slate-500 mt-1">{act.desc}</p>}
                          </div>
                        </div>
                      ))}
                      {recentActivity.length === 0 && (
                        <p className="text-sm text-slate-400 text-center py-6">No recent workspace activity yet.</p>
                      )}
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'Activity' && (
                <div className="animate-fade-in-up">
                  <section className="glass-panel rounded-2xl p-6 text-left">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-semibold text-white">Recent Activity Logs</h3>
                    </div>
                    <div className="space-y-6 max-h-[450px] overflow-y-auto scrollbar-thin pr-2">
                      {recentActivity.map((act) => (
                        <div key={act.id} className="flex gap-4 border-b border-white/5 pb-4 last:border-0 last:pb-0">
                          <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center flex-shrink-0 mt-1 text-purple-400 text-lg">
                            {act.type === 'chat' ? '💬' : act.type === 'join' ? '🚪' : act.type === 'invite' ? '➕' : act.type === 'create' ? '📁' : act.type === 'security' ? '🔑' : '👤'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                              <p className="text-sm font-semibold text-slate-200">
                                {act.text}
                              </p>
                              <span className="text-xs text-slate-500 whitespace-nowrap">{act.time}</span>
                            </div>
                            {act.desc && <p className="text-xs text-slate-400 mt-1 leading-relaxed">{act.desc}</p>}
                          </div>
                        </div>
                      ))}
                      {recentActivity.length === 0 && (
                        <p className="text-sm text-slate-400 text-center py-8">No recent workspace activity yet.</p>
                      )}
                    </div>
                    {hasMoreActivities && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <button
                          onClick={loadMoreActivities}
                          disabled={loadingMoreActivities}
                          className="w-full py-2 text-xs font-semibold text-purple-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {loadingMoreActivities ? 'Loading...' : 'Load more activity'}
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {activeTab === 'Rooms' && (
                <div className="animate-fade-in-up">
                  <section className="glass-panel rounded-2xl p-6 text-left">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-semibold text-white">Active Rooms ({rooms.length})</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {rooms.map((room) => (
                        <div 
                          key={room.id}
                          onClick={() => openRoomWithAutoJoin(room, user?.id, fetchRooms, navigate)}
                          className="p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/30 hover:bg-white/10 transition-all cursor-pointer flex items-center justify-between group hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <div className="flex items-center gap-3 truncate">
                            <div className="w-10 h-10 bg-purple-600/15 text-[#a78bfa] rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                              <RoomIcon
                                roomName={room.name}
                                isPrivate={room.isPrivate}
                                isVoiceChannel={room.isVoiceChannel}
                                size="md"
                                fallbackHashClassName="text-sm font-bold"
                              />
                            </div>
                            <div className="truncate">
                              <span className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">#{room.name}</span>
                              <p className="text-xs text-slate-500 truncate leading-relaxed mt-0.5">{room.description || 'No description provided.'}</p>
                            </div>
                          </div>
                          <div className="text-[#a78bfa] text-xs shrink-0 pl-2">
                            Enter →
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'Preferences' && (
                <div className="animate-fade-in-up">
                  <section className="glass-panel rounded-2xl p-6 text-left">
                    <h3 className="text-base font-semibold text-white mb-6">User Preferences</h3>
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <div>
                          <h4 className="text-sm font-semibold text-white mb-1">Appearance Theme</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">Customize your app interface layout styling.</p>
                        </div>
                        <select 
                          value={theme}
                          onChange={(e) => handleThemeChange(e.target.value)}
                          className="bg-obsidian-900 border border-[#2e3346] text-white text-xs rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer"
                        >
                          <option value="default">Dark Obsidian (Default)</option>
                          <option value="midnight">Midnight Blue</option>
                          <option value="cyberpunk">Cyberpunk</option>
                          <option value="purple">Purple Accent</option>
                          <option value="blue">Blue Accent</option>
                          <option value="emerald">Emerald Accent</option>
                          <option value="rose">Rose Accent</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-4 border-b border-white/5 pb-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-1">Funny Avatar Gender Category</h4>
                            <p className="text-xs text-slate-400 leading-relaxed">Assign a category of funny animals and characters to your user profile.</p>
                          </div>
                          <select 
                            value={gender}
                            onChange={(e) => handleGenderChange(e.target.value)}
                            className="bg-obsidian-900 border border-[#2e3346] text-white text-xs rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer"
                          >
                            <option value="male">Male ♂ (Lions, Bears, Gorillas)</option>
                            <option value="female">Female ♀ (Unicorns, Kittens, Bunnies)</option>
                            <option value="other">Secret Agent 🕶️ / Other (Aliens, Owls, Sloths)</option>
                          </select>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Choose Character Portrait or Upload Custom</label>
                            <button
                              type="button"
                              onClick={() => setShowAvatarPicker(true)}
                              className="text-xs font-semibold text-[#a78bfa] hover:text-white transition-colors cursor-pointer"
                            >
                              Browse All 50+ Avatars &amp; Colors →
                            </button>
                          </div>
                          <div className="flex gap-2.5 flex-wrap mb-4">
                            <label className="w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all border bg-obsidian-800 border-obsidian-750 hover:border-purple-500 hover:scale-105 cursor-pointer" title="Upload photo">
                              <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                              <i className="fa-solid fa-upload text-slate-400 hover:text-purple-400"></i>
                            </label>
                            {getAvatarsForGender(gender).slice(0, 10).map((av) => (
                              <button 
                                key={av.emoji}
                                type="button"
                                title={av.title}
                                onClick={() => handleAvatarChange(av.emoji)}
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all border p-0.5 cursor-pointer ${
                                  selectedAvatar === av.emoji 
                                    ? 'border-white scale-110 shadow-md shadow-purple-500/30' 
                                    : 'border-white/10 hover:border-purple-400 hover:scale-105'
                                }`}
                              >
                                <UserAvatar username={av.title} avatar={av.emoji} className="w-full h-full" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <div>
                          <h4 className="text-sm font-semibold text-white mb-1">Desktop Notifications</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">Receive status alerts on new room notifications.</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={notificationsEnabled}
                            onChange={(e) => setNotificationsEnabled(e.target.checked)}
                            className="sr-only peer" 
                          />
                          <div className="w-9 h-5 bg-obsidian-750 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <div>
                          <h4 className="text-sm font-semibold text-white mb-1">Sound Effects</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">Play audible alerts on incoming messages.</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={soundEffectsEnabled}
                            onChange={(e) => setSoundEffectsEnabled(e.target.checked)}
                            className="sr-only peer" 
                          />
                          <div className="w-9 h-5 bg-obsidian-750 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-white mb-1">Language & Localization</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">Set your preferred display and messaging language.</p>
                        </div>
                        <select className="bg-obsidian-900 border border-[#2e3346] text-white text-xs rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 outline-none">
                          <option>English (US)</option>
                          <option>Deutsch</option>
                          <option>Español</option>
                          <option>Français</option>
                        </select>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'Security' && (
                <div className="animate-fade-in-up">
                  <section className="glass-panel rounded-2xl p-6 text-left">
                    <h3 className="text-base font-semibold text-white mb-6">Security Settings</h3>
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-semibold text-white mb-4">Change Password</h4>
                        <div className="space-y-4 max-w-md">
                          <div>
                            <label className="text-xs text-slate-400 block mb-1">Current Password</label>
                            <input 
                              type="password" 
                              placeholder="••••••••" 
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              className="w-full bg-obsidian-900 border border-white/5 text-xs text-white rounded-lg px-3 py-2 focus:border-purple-500 outline-none" 
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-400 block mb-1">New Password</label>
                            <input 
                              type="password" 
                              placeholder="••••••••" 
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-full bg-obsidian-900 border border-white/5 text-xs text-white rounded-lg px-3 py-2 focus:border-purple-500 outline-none" 
                            />
                          </div>
                          <button 
                            onClick={handleUpdatePassword}
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
                          >
                            Update Password
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-white/5 pt-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-1">Two-Factor Authentication (2FA)</h4>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {is2faEnabled ? 'Protected with an authenticator app (TOTP).' : 'Secures your account with a 6-digit authenticator code on login.'}
                            </p>
                          </div>
                          {!is2faEnabled ? (
                            <button
                              onClick={async () => {
                                try {
                                  const res = await api.post('/api/auth/2fa/setup');
                                  setTwoFactorSetupSecret(res.data.secret);
                                  setTwoFactorSetupUri(res.data.otpauthUri);
                                  setTwoFactorVerifyCode('');
                                } catch (err: any) {
                                  addToast(err?.response?.data?.message || 'Failed to initialize 2FA setup.', 'error');
                                }
                              }}
                              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/30 text-emerald-200 transition-all cursor-pointer"
                            >
                              Set Up 2FA
                            </button>
                          ) : (
                            <button
                              onClick={() => setShowDisable2faPrompt((prev) => !prev)}
                              className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/30 text-red-200 transition-all cursor-pointer"
                            >
                              Disable 2FA
                            </button>
                          )}
                        </div>

                        {twoFactorSetupSecret && !is2faEnabled && (
                          <div className="p-4 rounded-xl bg-obsidian-900/80 border border-white/10 space-y-3">
                            <p className="text-xs text-slate-300">
                              Add this key to Google Authenticator / Authy / 1Password, then enter the 6-digit code below:
                            </p>
                            <div className="flex items-center justify-between gap-2 bg-black/30 px-3 py-2 rounded-lg border border-white/5">
                              <code className="text-xs text-purple-300 font-mono select-all">{twoFactorSetupSecret}</code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(twoFactorSetupUri || twoFactorSetupSecret);
                                  addToast('2FA setup secret copied!', 'info');
                                }}
                                className="text-xs text-slate-400 hover:text-white cursor-pointer"
                              >
                                Copy
                              </button>
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={twoFactorVerifyCode}
                                onChange={(e) => setTwoFactorVerifyCode(e.target.value)}
                                placeholder="6-digit code"
                                className="w-40 bg-obsidian-900 border border-white/10 text-xs text-white rounded-lg px-3 py-2 focus:border-purple-500 outline-none tracking-widest"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await api.post('/api/auth/2fa/enable', { code: twoFactorVerifyCode.trim() });
                                    setIs2faEnabled(true);
                                    setTwoFactorSetupSecret(null);
                                    setTwoFactorSetupUri(null);
                                    setTwoFactorVerifyCode('');
                                    await refreshUser();
                                    addToast('Two-Factor Authentication enabled!', 'success');
                                  } catch (err: any) {
                                    addToast(err?.response?.data?.message || 'Invalid verification code.', 'error');
                                  }
                                }}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                              >
                                Verify & Enable
                              </button>
                            </div>
                          </div>
                        )}

                        {showDisable2faPrompt && is2faEnabled && (
                          <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 flex flex-wrap items-center gap-2">
                            <input
                              type="password"
                              value={twoFactorDisablePassword}
                              onChange={(e) => setTwoFactorDisablePassword(e.target.value)}
                              placeholder="Enter current password to disable 2FA"
                              className="flex-1 min-w-[200px] bg-obsidian-900 border border-white/10 text-xs text-white rounded-lg px-3 py-2 outline-none"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api.post('/api/auth/2fa/disable', { password: twoFactorDisablePassword });
                                  setIs2faEnabled(false);
                                  setShowDisable2faPrompt(false);
                                  setTwoFactorDisablePassword('');
                                  await refreshUser();
                                  addToast('Two-Factor Authentication disabled.', 'info');
                                } catch (err: any) {
                                  addToast(err?.response?.data?.message || 'Failed to disable 2FA.', 'error');
                                }
                              }}
                              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Confirm Disable
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>
              )}

            </div>

            {/* Right Sidebar (Completion stats, account settings, connections) */}
            <div className="space-y-6 shrink-0">
              
              <section className="glass-panel rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-6">Profile Completion</h3>
                <div className="flex items-center gap-5 mb-6">
                  <div className="relative w-16 h-16 flex-shrink-0">
                    <svg className="w-full h-full -rotate-90 origin-center" viewBox="0 0 100 100">
                      <circle className="text-obsidian-700 stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8"></circle>
                      <circle className="text-purple-500 stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8" strokeDasharray="251.2" strokeDashoffset={profileStrokeDashoffset} strokeLinecap="round"></circle>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-white">{profileCompletionPercentage}%</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-200 mb-1">{profileCompletionPercentage === 100 ? 'All done!' : 'Almost there!'}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{profileCompletionPercentage === 100 ? 'Your profile is complete.' : 'Complete profile for more features.'}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {profileCompletionItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs text-slate-300">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-white shrink-0 ${item.done ? 'bg-purple-600' : 'border border-slate-650'}`}>
                        {item.done && '✓'}
                      </div>
                      <span className={item.done ? 'line-through text-slate-500' : ''}>{item.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="glass-panel rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-5">Account</h3>
                <div className="space-y-5">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Email</p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-300 truncate pr-2">{user ? `${user.username.toLowerCase()}@example.com` : 'alex.johnson@example.com'}</p>
                      <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold rounded uppercase tracking-wide">Verified</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Username</p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-300">@{user ? user.username.toLowerCase() : 'alexjohnson'}</p>
                      <button 
                        className="text-slate-500 hover:text-white transition-colors cursor-pointer" 
                        title="Copy Username" 
                        onClick={() => navigator.clipboard.writeText(user ? `@${user.username.toLowerCase()}` : '@alexjohnson')}
                      >
                        <i className="fa-regular fa-copy text-xs"></i>
                      </button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Password</p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-355 tracking-widest">••••••••••</p>
                      <button onClick={() => setActiveTab('Security')} className="text-xs font-semibold text-purple-400 hover:text-purple-300">Change</button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Two-Factor Authentication</p>
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-0.5 text-[10px] font-semibold rounded uppercase tracking-wide ${
                        is2faEnabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                      }`}>
                        {is2faEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="glass-panel rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-5">Connections</h3>
                <AvatarCircles
                  className="-space-x-1.5"
                  avatarClassName="h-8 w-8 border-obsidian-800 text-[9px]"
                  countClassName="h-8 w-8 border-obsidian-800 bg-obsidian-700 text-[10px] text-slate-300"
                  numPeople={12}
                  avatarUrls={[
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Sarah Wilson',
                      fallbackText: 'SW',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'David Brown',
                      fallbackText: 'DB',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Emily Davis',
                      fallbackText: 'ED',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Michael Chen',
                      fallbackText: 'MC',
                    },
                  ]}
                />
                <p className="text-xs text-slate-400 mt-4 leading-none">You have 18 connections</p>
              </section>

            </div>

          </div>

        </div>

      </main>

      {showAllBadges && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm cursor-pointer"
          onClick={() => setShowAllBadges(false)}
        >
          <div 
            className="bg-[#151723] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative text-left cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowAllBadges(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white hover:bg-white/15 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer text-base"
              title="Close modal"
            >
              ✕
            </button>
            <h3 className="text-base font-bold text-white mb-4">All Badges</h3>
            <div className="grid grid-cols-2 gap-4 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
              {[
                { title: 'Early Adopter', desc: 'Joined early', icon: '🚀' },
                { title: 'Helpful User', desc: '25+ reactions', icon: '⚡' },
                { title: 'Community Member', desc: 'Active in 10+ rooms', icon: '👥' },
                { title: 'Supporter', desc: 'Helps others', icon: '🛡️' },
                { title: 'Conversation Starter', desc: 'Created a thread', icon: '💬' },
                { title: 'Super Sender', desc: '100+ messages sent', icon: '🔥' },
                { title: 'Night Owl', desc: 'Active past midnight', icon: '🦉' },
                { title: 'Bug Hunter', desc: 'Reported an issue', icon: '🐛' },
              ].map((badge, i) => (
                <div key={i} className="bg-white/5 border border-white/5 p-3 rounded-xl flex flex-col items-center text-center">
                  <div className="text-2xl mb-2">{badge.icon}</div>
                  <span className="text-xs font-semibold text-white block">{badge.title}</span>
                  <span className="text-[10px] text-slate-400 mt-1 leading-tight">{badge.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <AvatarPickerModal
        isOpen={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        currentAvatar={selectedAvatar}
        username={user?.username || 'SyncStream'}
        displayName={user?.displayName || user?.username || ''}
        onSave={handleAvatarChange}
      />
    </div>
  );
};

export default ProfilePage;

