import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getAvatarForUser } from '../utils/avatarHelper';
import { ThreadPanel } from '../components/chat/ThreadPanel';
import { VideoGrid } from '../components/chat/VideoGrid';
import { useWebRTC } from '../hooks/useWebRTC';
import { fileService } from '../services/fileService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from '../components/chat/CodeBlock';
import { useToast } from '../context/ToastContext';
import { LinkPreviewCard } from '../components/chat/LinkPreviewCard';
import { useNotification } from '../context/NotificationContext';
import { E2EEAttachment } from '../components/chat/E2EEAttachment';
import type { GalleryImage } from '../components/modals/ImageGalleryModal';
import { TicTacToeBoard } from '../components/chat/games/TicTacToeBoard';
import { DEFAULT_SKRIBBL_URL, extractSkribblUrl, normalizeSkribblUrl } from '../utils/skribblHelper';
import { VoiceLoungeSidebarSection } from '../components/chat/VoiceLoungeSidebarSection';
import { VoiceLoungeDock } from '../components/chat/VoiceLoungeDock';
import { Virtuoso } from 'react-virtuoso';
import type { VirtuosoHandle } from 'react-virtuoso';
import { motion } from 'framer-motion';

const RoomDetailsModal = lazy(() => import('../components/modals/RoomDetailsModal'));
const CreatePollModal = lazy(() => import('../components/modals/CreatePollModal'));
const ImageGalleryModal = lazy(() =>
  import('../components/modals/ImageGalleryModal').then((m) => ({ default: m.ImageGalleryModal }))
);
const Whiteboard = lazy(() =>
  import('../components/chat/Whiteboard').then((m) => ({ default: m.Whiteboard }))
);
const SkribblPanel = lazy(() =>
  import('../components/chat/games/SkribblPanel').then((m) => ({ default: m.SkribblPanel }))
);

const VanishTimer: React.FC<{
  messageId: string;
  roomId: string;
  deleteMessage: (roomId: string, messageId: string) => void;
  senderId: string;
  currentUserId: string;
}> = ({ messageId, roomId, deleteMessage, senderId, currentUserId }) => {
  const [timeLeft, setTimeLeft] = useState(10);

  useEffect(() => {
    if (timeLeft <= 0) {
      if (senderId === currentUserId) {
        // Only sender initiates deletion to avoid multiple network calls,
        // or just let it self-destruct visually for others. We'll delete it from DB via sender.
        deleteMessage(roomId, messageId);
      }
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, messageId, roomId, deleteMessage, senderId, currentUserId]);

  return (
    <span className="text-[10px] text-red-400 font-mono flex items-center gap-1 border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 rounded ml-2 animate-pulse">
      <i className="fa-solid fa-fire text-[9px]"></i> {timeLeft}s
    </span>
  );
};

interface Member {
  id: string;
  username: string;
  role?: string;
  status?: 'ONLINE' | 'AWAY' | 'OFFLINE' | 'DO_NOT_DISTURB';
}

import UserProfilePopover from '../components/profile/UserProfilePopover';
import MentionAutocomplete from '../components/chat/MentionAutocomplete';

interface RoomDetails {
  id: string;
  name: string;
  description?: string;
  isPrivate?: boolean;
  isDirectMessage?: boolean;
  ownerId?: string;
  members?: string[];
  admins?: string[];
  moderators?: string[];
  bannedUsers?: string[];
  isVoiceChannel?: boolean;
  customRoles?: any[];
  memberRoles?: Record<string, string>;
  otherUsername?: string;
  otherUserAvatar?: string;
  otherUserPublicKey?: string;
}

const markdownComponents: any = {
  code({_node, inline, className, children, ...props}: any) {
    const match = /language-(\w+)/.exec(className || '')
    return !inline && match ? (
      <CodeBlock language={match[1]} {...props}>
        {children}
      </CodeBlock>
    ) : (
      <code className={className} {...props}>
        {children}
      </code>
    )
  },
  a: ({_node, ...props}: any) => {
    if (props.href?.startsWith('#mention-')) {
      return <span className="font-semibold text-brand-400 bg-brand-500/20 px-1.5 py-0.5 rounded-md text-sm">{props.children}</span>;
    }
    return <a {...props} className="text-[#a78bfa] hover:underline" />;
  },
  img: ({_node, ...props}: any) => {
    const src = props.src || '';
    if (src.startsWith('/api/files/download/') || src.startsWith('/api/files/')) {
      const fileId = src.split('/').pop() || '';
      const resolvedSrc = fileId ? fileService.getFileUrl(fileId) : src;
      return <img {...props} src={resolvedSrc} className="inline-block w-6 h-6 object-contain align-middle mx-0.5 rounded" title={`:${props.alt}:`} />;
    }
    return <img {...props} className="max-w-full rounded-md mt-2" />;
  }
};

/**
 * Core real-time chat interface for room messaging and WebRTC calls.
 */
const RoomChatPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user, logout, privateKey } = useAuth();
  const { 
    connectionStatus, messages, typingUsers, presenceUsers, readReceipts, unreadRoomCounts,
    joinRoom, leaveRoom, sendMessage, sendReaction, sendTyping, loadMessages, hasMoreMessages, loadMoreMessages, updateMessage, sendReadReceipt, getStompClient, sendWebRtcSignal, editMessage, deleteMessage, sendPollVote
  } = useSocket();
  const { notifications, markAsRead: markNotificationAsRead } = useNotification();

  const {
    inCall,
    localStream,
    remoteStreams,
    isMicOn,
    isVideoOn,
    startCall,
    leaveCall,
    toggleMic,
    toggleVideo,
    toggleScreenShare,
    isScreenSharing,
  } = useWebRTC({
    roomId: roomId || '',
    userId: user?.id || '',
    username: user?.username || '',
    getStompClient,
    sendWebRtcSignal,
  });

  const { addToast } = useToast();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const feedStartRef = useRef<HTMLDivElement | null>(null);
  const virtuosoRef = useRef<VirtuosoHandle | null>(null);
  const initialScrolledRoomRef = useRef<string | null>(null);
  const isAtBottomRef = useRef(true);
  const prevMsgCountRef = useRef(0);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newMessagesBelowCount, setNewMessagesBelowCount] = useState(0);

  const [room, setRoom] = useState<RoomDetails | null>(null);
  
  const [currentUserPerms, setCurrentUserPerms] = useState<string[]>([]);
  useEffect(() => {
    if (room && user) {
      if (room.ownerId === user.id) {
        setCurrentUserPerms(['PIN_MESSAGES', 'MUTE_USERS', 'MANAGE_WEBHOOKS']);
      } else if (room.memberRoles && room.memberRoles[user.id]) {
        const roleId = room.memberRoles[user.id];
        const role = room.customRoles?.find((r: any) => r.id === roleId);
        if (role) {
          setCurrentUserPerms(role.permissions || []);
        } else {
          setCurrentUserPerms([]);
        }
      } else {
        setCurrentUserPerms([]);
      }
    }
  }, [room, user]);

  const [inputText, setInputText] = useState('');
  
  // Slash Commands State
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [commandFilter, setCommandFilter] = useState('');
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);

  const SLASH_COMMANDS = [
    { command: '/poll', description: 'Create a new poll' },
    { command: '/skribbl', description: 'Play Skribbl.io (Draw & Guess)' },
    { command: '/shrug', description: 'Append ¯\\_(ツ)_/¯' },
    { command: '/tictactoe', description: 'Start a game of Tic-Tac-Toe' },
    { command: '/addemoji', description: 'Upload a custom emoji (attach an image and type /addemoji <name>)' },
    { command: '/help', description: 'List all available commands' }
  ];

  const filteredCommands = SLASH_COMMANDS.filter(c => c.command.startsWith(commandFilter.toLowerCase()));

  const shareSkribblInvite = (url: string, actionLabel = 'started a game of Skribbl.io') => {
    if (!roomId || !user) return;
    const safeUrl = normalizeSkribblUrl(url) || DEFAULT_SKRIBBL_URL;
    sendMessage(
      roomId,
      `🎨 ${user.username} ${actionLabel}! Play Draw & Guess: ${safeUrl}`,
      Math.random().toString(36).substring(2, 15)
    );
  };

  const launchSkribbl = (rawArg?: string, postToChat = true) => {
    const normalized = rawArg ? normalizeSkribblUrl(rawArg) : DEFAULT_SKRIBBL_URL;
    if (rawArg && !normalized) {
      addToast('Please pass a valid https://skribbl.io/ link (e.g., /skribbl https://skribbl.io/?code)', 'error');
      return;
    }
    const targetUrl = normalized || DEFAULT_SKRIBBL_URL;
    setSkribblUrl(targetUrl);
    setActiveView('skribbl');
    if (postToChat) {
      shareSkribblInvite(targetUrl);
    }
  };

  const executeCommand = (cmd: string, args?: string) => {
    switch (cmd) {
      case '/poll':
        setIsPollModalOpen(true);
        setInputText('');
        break;
      case '/skribbl':
        launchSkribbl(args, true);
        setInputText('');
        break;
      case '/shrug':
        setInputText(prev => prev.replace(/^\/shrug/i, '').trim() + ' ¯\\_(ツ)_/¯');
        break;
      case '/help':
        addToast('Commands: /poll, /skribbl, /shrug, /tictactoe, /addemoji, /help', 'info');
        setInputText('');
        break;
      case '/tictactoe':
        if (roomId && user) {
          sendMessage(
            roomId, 
            '🎮 Started a game of Tic-Tac-Toe!', 
            Math.random().toString(36).substring(2, 15), 
            undefined, 
            undefined, 
            false, 
            {
              gameType: 'TICTACTOE',
              board: Array(9).fill(null),
              player1Id: user.id,
              player1Name: user.username,
              currentTurnId: user.id,
              isGameOver: false
            }
          );
        }
        setInputText('');
        break;
    }
    setShowCommandMenu(false);
  };
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [pinnedClosed, setPinnedClosed] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [showMembersSidebar, setShowMembersSidebar] = useState(true);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState(0);
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const [showCustomEmojiModal, setShowCustomEmojiModal] = useState(false);
  const [customEmojiShortcut, setCustomEmojiShortcut] = useState('');
  const [customEmojiFile, setCustomEmojiFile] = useState<File | null>(null);
  const [uploadingCustomEmoji, setUploadingCustomEmoji] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [selectedThreadMsg, setSelectedThreadMsg] = useState<any | null>(null); // For composing a reply
  const [activeThreadMsg, setActiveThreadMsg] = useState<any | null>(null); // For viewing a thread
  const [showRoomDetails, setShowRoomDetails] = useState(false);
  
  const [activeView, setActiveView] = useState<'chat' | 'whiteboard' | 'skribbl'>('chat');
  const [skribblUrl, setSkribblUrl] = useState<string>(DEFAULT_SKRIBBL_URL);
  const [isVanishMode, setIsVanishMode] = useState(false);
  
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editInputText, setEditInputText] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [pinnedMessages, setPinnedMessages] = useState<any[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedProfileUsername, setSelectedProfileUsername] = useState<string | null>(null);
  const [profilePopoverPos, setProfilePopoverPos] = useState({ x: 0, y: 0 });

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingCancelledRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setFilePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const [decryptedMessages, setDecryptedMessages] = useState<Record<string, string>>({});
  const [otherUserPubKey, setOtherUserPubKey] = useState<CryptoKey | null>(null);
  const [sharedSecret, setSharedSecret] = useState<CryptoKey | null>(null);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryInitialIndex, setGalleryInitialIndex] = useState(0);

  const [customEmojis, setCustomEmojis] = useState<any[]>([]);

  useEffect(() => {
    import('../services/emojiService').then(({ emojiService }) => {
      emojiService.getAllEmojis().then(emojis => {
        setCustomEmojis(emojis);
      }).catch(err => console.error("Failed to fetch custom emojis:", err));
    });
  }, []);

  const parseEmojis = (text: string) => {
    let parsed = text;
    customEmojis.forEach(emoji => {
      // Replace :shortcut: with ![shortcut](imageUrl) so Markdown renders it as an image
      const regex = new RegExp(`:${emoji.shortcut}:`, 'g');
      parsed = parsed.replace(regex, `![${emoji.shortcut}](${emoji.imageUrl})`);
    });
    return parsed;
  };

  const handleAvatarClick = (username: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // For avatars in the main chat area (left side), popover should open to the right
    // For avatars in the member list (right side), popover should open to the left
    const isRightSide = rect.left > window.innerWidth / 2;
    setProfilePopoverPos({ 
      x: isRightSide ? rect.left - 300 : rect.right + 10, 
      y: rect.top + rect.height / 2 
    });
    setSelectedProfileUsername(username);
  };

  const handleReplyClick = (msg: any) => {
    setSelectedThreadMsg(msg);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleViewThreadClick = (msg: any) => {
    setActiveThreadMsg(msg);
  };

  const typingTimeoutRef = useRef<any>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setShowPlusMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const { rooms, onOpenCreateModal } = useOutletContext<{ 
    rooms: RoomDetails[]; 
    onOpenCreateModal: () => void;
  }>() as any;

  // Initialize Room & subscriptions
  useEffect(() => {
    if (!roomId) return;

    const initRoom = async () => {
      try {
        setLoadingRoom(true);
        const res = await api.get(`/api/rooms/${roomId}`);
        setRoom(res.data);
        
        joinRoom(roomId);
        loadMessages(roomId);

        // Auto-join call if it's a voice channel and not already in call
        if (res.data.isVoiceChannel) {
          // We can't guarantee `inCall` state is fresh here if it changes in another effect,
          // but we can just call startCall which should handle it.
        }
      } catch (err) {
        console.error('Failed to initialize room page', err);
      } finally {
        setLoadingRoom(false);
      }
    };

    initRoom();

    return () => {
      leaveRoom(roomId);
    };
  }, [roomId, joinRoom, loadMessages, leaveRoom]);

  // Handle auto-joining for voice channels when room is loaded
  useEffect(() => {
    if (room?.isVoiceChannel && !inCall) {
      startCall(true); // true = start with video OFF
    }
  }, [room?.isVoiceChannel, inCall, startCall]);

  // Scroll to bottom
  const roomMessages = React.useMemo(() => (roomId && messages[roomId]) || [], [roomId, messages]);
  const decryptedMessagesRef = useRef<Record<string, string>>({});
  useEffect(() => {
    decryptedMessagesRef.current = decryptedMessages;
  }, [decryptedMessages]);

  const galleryImages = React.useMemo<GalleryImage[]>(() => {
    return roomMessages
      .filter((m: any) => m.attachmentId && m.messageType === 'IMAGE')
      .map((m: any) => ({
        id: m.id || m.sequenceNumber,
        url: fileService.getFileUrl(m.attachmentId),
        fileName: m.fileName || 'Image',
        senderName: m.senderName || 'Unknown',
        timestamp: m.createdAt || m.timestamp
      }));
  }, [roomMessages]);

  useEffect(() => {
    if (room?.isDirectMessage && privateKey) {
       if (room.otherUserPublicKey) {
         import('../services/cryptoService').then(({ cryptoService }) => {
           cryptoService.importPublicKey(room.otherUserPublicKey!).then(key => {
             setOtherUserPubKey(key);
           }).catch(console.error);
         });
       } else {
         // Fallback if not populated
         const otherUserId = room.members?.find(m => m !== user?.id);
         if (otherUserId) {
           api.get(`/api/crypto/users/${otherUserId}/public-key`).then(async (res) => {
             if (res.status === 200 && res.data.publicKey) {
               const { cryptoService } = await import('../services/cryptoService');
               const key = await cryptoService.importPublicKey(res.data.publicKey);
               setOtherUserPubKey(key);
             }
           }).catch(console.error);
         }
       }
    }
  }, [room, privateKey, user]);

  useEffect(() => {
     if (privateKey && otherUserPubKey) {
        import('../services/cryptoService').then(({cryptoService}) => {
           cryptoService.deriveSharedSecret(privateKey, otherUserPubKey).then(setSharedSecret).catch(console.error);
        });
     }
  }, [privateKey, otherUserPubKey]);

  useEffect(() => {
    if (!sharedSecret) return;
    const newDecrypted: Record<string, string> = {};
    let hasChanges = false;
    
    const decryptAll = async () => {
      const { cryptoService } = await import('../services/cryptoService');
      for (const msg of roomMessages) {
        if (msg.content?.startsWith('E2EE:') && !decryptedMessagesRef.current[msg.id || msg.sequenceNumber]) {
           try {
             const decrypted = await cryptoService.decryptMessage(msg.content, sharedSecret);
             newDecrypted[msg.id || msg.sequenceNumber] = decrypted;
             hasChanges = true;
           } catch {
             newDecrypted[msg.id || msg.sequenceNumber] = '🔒 (Decryption failed)';
             hasChanges = true;
           }
        }
      }
      if (hasChanges) {
        setDecryptedMessages((prev) => ({ ...prev, ...newDecrypted }));
      }
    };
    decryptAll();
  }, [roomMessages, sharedSecret]);

  // Infinite Scroll: Detect when the feed start is visible to load older messages
  useEffect(() => {
    const el = feedStartRef.current;
    if (!el || !roomId || !hasMoreMessages[roomId]) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMoreMessages(roomId);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [roomId, hasMoreMessages, loadMoreMessages]);

  // Reset scroll counters on room change & track new messages arriving while scrolled up
  useEffect(() => {
    prevMsgCountRef.current = 0;
    isAtBottomRef.current = true;
    setIsAtBottom(true);
    setNewMessagesBelowCount(0);
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    if (roomMessages.length > prevMsgCountRef.current && initialScrolledRoomRef.current === roomId && !isAtBottomRef.current) {
      const delta = roomMessages.length - prevMsgCountRef.current;
      setNewMessagesBelowCount((prev) => prev + delta);
    }
    prevMsgCountRef.current = roomMessages.length;
  }, [roomId, roomMessages.length]);

  const scrollToLatest = () => {
    if (roomMessages.length === 0) return;
    virtuosoRef.current?.scrollToIndex({
      index: roomMessages.length - 1,
      align: 'end',
      behavior: 'smooth',
    });
    isAtBottomRef.current = true;
    setIsAtBottom(true);
    setNewMessagesBelowCount(0);
  };

  // Scroll to bottom once initial messages load for a room
  useEffect(() => {
    if (!roomId || roomMessages.length === 0) return;
    if (initialScrolledRoomRef.current !== roomId) {
      initialScrolledRoomRef.current = roomId;
      requestAnimationFrame(() => {
        virtuosoRef.current?.scrollToIndex({
          index: roomMessages.length - 1,
          align: 'end',
          behavior: 'auto',
        });
      });
    }
  }, [roomId, roomMessages.length]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent | React.KeyboardEvent) => {
    if (e) {
      e.preventDefault();
    }
    if ((!inputText.trim() && !selectedFile) || !roomId) return;

    if (inputText.trim().toLowerCase() === '/skribbl' || inputText.trim().toLowerCase().startsWith('/skribbl ')) {
      const arg = inputText.trim().slice('/skribbl'.length).trim();
      executeCommand('/skribbl', arg || undefined);
      return;
    }

    if (inputText.trim().startsWith('/addemoji')) {
      const parts = inputText.trim().split(' ');
      if (parts.length < 2 || !selectedFile) {
        addToast('Please attach an image and provide a shortcut name (e.g., /addemoji pepe)', 'error');
        return;
      }
      const shortcut = parts[1].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
      setUploading(true);
      try {
        const { emojiService } = await import('../services/emojiService');
        await emojiService.createEmoji(shortcut, selectedFile);
        addToast(`Emoji :${shortcut}: added successfully!`, 'success');
        // Refresh emojis
        const emojis = await emojiService.getAllEmojis();
        setCustomEmojis(emojis);
      } catch (err: any) {
        addToast(err.response?.data || 'Failed to add emoji', 'error');
      } finally {
        setUploading(false);
        setSelectedFile(null);
        setInputText('');
      }
      return;
    }

    let attachmentData = null;
    
    if (selectedFile) {
      setUploading(true);
      try {
        let fileToUpload = selectedFile;
        // If E2EE is enabled, encrypt the file first
        if (room?.isDirectMessage && sharedSecret) {
           const { cryptoService } = await import('../services/cryptoService');
           fileToUpload = await cryptoService.encryptFile(selectedFile, sharedSecret);
        }

        const uploadRes = await fileService.uploadFile(fileToUpload);
        attachmentData = {
          messageType: selectedFile.type.startsWith('image/') ? 'IMAGE' : selectedFile.type.startsWith('audio/') ? 'AUDIO' : 'FILE',
          attachmentId: uploadRes.fileId,
          fileName: uploadRes.fileName,
          fileSize: uploadRes.fileSize,
          fileType: uploadRes.fileType,
        };
      } catch (err) {
        console.error('File upload failed', err);
        setUploading(false);
        // Show alert or toast here ideally
        return;
      }
      setUploading(false);
      setSelectedFile(null);
    }

    let finalContent = inputText.trim();
    if (room?.isDirectMessage && sharedSecret) {
       const { cryptoService } = await import('../services/cryptoService');
       finalContent = await cryptoService.encryptMessage(finalContent, sharedSecret);
    }

    sendMessage(roomId, finalContent, Math.random().toString(36).substring(2, 15), selectedThreadMsg?.id, attachmentData, isVanishMode);
    setInputText('');
    setSelectedThreadMsg(null);
    setTimeout(() => {
      if (roomMessages.length > 0) {
        virtuosoRef.current?.scrollToIndex({ index: roomMessages.length, align: 'end', behavior: 'smooth' });
      }
    }, 80);

    isTypingRef.current = false;
    sendTyping(roomId, false);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!roomId) return;

    if (showCommandMenu) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCommandIndex(prev => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCommandIndex(prev => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (filteredCommands.length > 0) {
          executeCommand(filteredCommands[selectedCommandIndex].command);
        }
        return;
      }
      if (e.key === 'Escape') {
        setShowCommandMenu(false);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      sendTyping(roomId, true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      sendTyping(roomId, false);
    }, 2000);
  };

  const handleLeaveRoom = async () => {
    if (!roomId) return;
    try {
      await api.post(`/api/rooms/${roomId}/leave`);
      navigate('/dashboard');
    } catch (err) {
      console.error('Failed to leave room', err);
      navigate('/dashboard');
    }
  };

  const handleAddReaction = (msg: any, emoji: string) => {
    if (!roomId || !user) return;
    const existingUsers = msg.reactions?.[emoji] || [];
    const isActive = existingUsers.includes(user.username);
    sendReaction(roomId, msg.id || msg.sequenceNumber.toString(), emoji, !isActive);
  };

  const handleStartRecording = async () => {
    setShowCommandMenu(false);
    setShowEmojiPicker(false);
    setShowPlusMenu(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      addToast('Voice recording is not supported in this browser.', 'error');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      addToast('MediaRecorder API is unavailable in this browser.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4'
      ];
      const supportedMimeType = preferredMimeTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const mediaRecorder = supportedMimeType
        ? new MediaRecorder(stream, { mimeType: supportedMimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      recordingCancelledRef.current = false;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());

        if (recordingCancelledRef.current) {
          audioChunksRef.current = [];
          setRecordingSeconds(0);
          return;
        }

        const mimeType = mediaRecorder.mimeType || supportedMimeType || 'audio/webm';
        const ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') ? 'm4a' : 'webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size === 0) {
          addToast('No audio captured. Please check your microphone and try again.', 'error');
          return;
        }
        const audioFile = new File([audioBlob], `voice-message-${Date.now()}.${ext}`, { type: mimeType });
        setSelectedFile(audioFile);
        setRecordingSeconds(0);
        addToast('Voice recording ready! Preview or click Send.', 'success');
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied or error:', err);
      addToast('Microphone access denied or no microphone found.', 'error');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleCancelRecording = () => {
    recordingCancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingSeconds(0);
    addToast('Voice recording discarded.', 'info');
  };

  const handleMicClick = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const handleCreateCustomEmoji = async (e: React.FormEvent) => {
    e.preventDefault();
    const shortcut = customEmojiShortcut.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    if (!shortcut || !customEmojiFile) {
      addToast('Provide a shortcut name (letters/numbers/underscore) and an image file.', 'error');
      return;
    }
    setUploadingCustomEmoji(true);
    try {
      const { emojiService } = await import('../services/emojiService');
      await emojiService.createEmoji(shortcut, customEmojiFile);
      const emojis = await emojiService.getAllEmojis();
      setCustomEmojis(emojis);
      setInputText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}:${shortcut}: `);
      setShowCustomEmojiModal(false);
      setCustomEmojiShortcut('');
      setCustomEmojiFile(null);
      addToast(`Custom emoji :${shortcut}: uploaded!`, 'success');
    } catch (err: any) {
      addToast(err.response?.data || 'Failed to upload custom emoji', 'error');
    } finally {
      setUploadingCustomEmoji(false);
    }
  };

  const memberList: Member[] = (room?.members || []).map((userId) => {
    const presence = presenceUsers[userId];
    return {
      id: userId,
      username: presence?.username || `User_${userId.substring(0, 4)}`,
      status: presence?.status || 'OFFLINE',
    };
  });

  const filteredMembers = memberList.filter(m =>
    m.username.toLowerCase().includes(memberSearchQuery.trim().toLowerCase())
  );
  const onlineMembers = filteredMembers.filter(m => m.status === 'ONLINE');
  const awayMembers = filteredMembers.filter(m => m.status === 'AWAY');
  const dndMembers = filteredMembers.filter(m => m.status === 'DO_NOT_DISTURB');
  const offlineMembers = filteredMembers.filter(m => m.status === 'OFFLINE');

  const currentRoomTypingMap = (roomId && typingUsers[roomId]) || {};
  const typingUsernames = Object.keys(currentRoomTypingMap).filter(
    (username) => currentRoomTypingMap[username] && username !== user?.username
  );



  const handleMemberAction = async (targetUserId: string, action: 'promote_admin' | 'promote_mod' | 'demote' | 'kick' | 'ban') => {
    if (!roomId) return;
    try {
      if (action === 'promote_admin') {
        await api.post(`/api/rooms/${roomId}/roles/${targetUserId}`, { role: 'ADMIN' });
      } else if (action === 'promote_mod') {
        await api.post(`/api/rooms/${roomId}/roles/${targetUserId}`, { role: 'MODERATOR' });
      } else if (action === 'demote') {
        await api.post(`/api/rooms/${roomId}/roles/${targetUserId}`, { role: 'MEMBER' });
      } else if (action === 'kick') {
        await api.post(`/api/rooms/${roomId}/kick/${targetUserId}`);
      } else if (action === 'ban') {
        await api.post(`/api/rooms/${roomId}/ban/${targetUserId}`);
      }
      
      const res = await api.get(`/api/rooms/${roomId}`);
      setRoom(res.data);
      addToast(`Action ${action} successful`, 'success');
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to apply action', 'error');
    }
  };

  const handleAssignCustomRole = async (targetUserId: string, roleId: string) => {
    if (!roomId) return;
    try {
      await api.put(`/api/rooms/${roomId}/members/${targetUserId}/role`, { roleId });
      const res = await api.get(`/api/rooms/${roomId}`);
      setRoom(res.data);
      addToast('Role assigned successfully', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to assign role', 'error');
    }
  };

  const formatTime = (ts?: string) => {
    if (!ts) return '10:30 AM';
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return ts;
    }
  };

  if (loadingRoom) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0f111a] text-white">
        <div className="space-y-4">
          <div className="w-10 h-10 border-4 border-[#7c3aed] border-t-transparent rounded-full animate-spin mx-auto shrink-0 aspect-square"></div>
          <p className="text-sm text-[#94a3b8]">Loading workspace chat...</p>
        </div>
      </div>
    );
  }

  const renderMemberItem = (m: any, statusColorClass: string, isOffline: boolean = false) => {
    const roleId = room?.memberRoles?.[m.id];
    const customRole = roleId ? room?.customRoles?.find((r: any) => r.id === roleId) : null;
    
    return (
      <li key={m.id} className={`flex items-center justify-between group cursor-pointer ${isOffline ? 'opacity-50' : ''}`}>
        <div className="flex items-center gap-3">
          <div className="relative cursor-pointer" onClick={(e) => handleAvatarClick(m.username, e)}>
            <div className={`w-8 h-8 rounded-full bg-[#3b4155]/20 flex items-center justify-center text-lg select-none shrink-0 aspect-square ${isOffline ? 'grayscale' : ''}`}>
              {getAvatarForUser(m.username, presenceUsers)}
            </div>
            <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 ${statusColorClass} border-2 border-[#151723] rounded-full`}></span>
          </div>
          <div>
            <div className="flex flex-col">
              <div className="text-[15px] font-medium flex items-center gap-1.5 flex-wrap">
                <span className="text-white">{m.username}</span>
                {m.id === room?.ownerId && (
                  <span className="text-[9px] bg-purple-900/60 text-purple-200 border border-purple-700/50 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider">Owner</span>
                )}
                {room?.admins?.includes(m.id) && m.id !== room?.ownerId && (
                  <span className="text-[9px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider">Admin</span>
                )}
                {room?.moderators?.includes(m.id) && (
                  <span className="text-[9px] bg-emerald-900/60 text-emerald-200 border border-emerald-700/50 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider">Mod</span>
                )}
                {customRole && (
                  <span 
                    className="text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider border"
                    style={{ 
                      backgroundColor: `${customRole.color}20`, 
                      color: customRole.color, 
                      borderColor: `${customRole.color}50` 
                    }}
                  >
                    {customRole.name}
                  </span>
                )}
                {m.username === user?.username && (
                  <span className="text-text-muted text-xs font-normal">(You)</span>
                )}
              </div>
              
              {user?.id && (room?.ownerId === user.id || room?.admins?.includes(user.id) || room?.moderators?.includes(user.id)) && user.id !== m.id && (
                <div className="hidden group-hover:flex flex-wrap gap-1 mt-1 items-center">
                  {(room?.ownerId === user.id || room?.admins?.includes(user.id)) && (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); handleMemberAction(m.id, 'kick'); }} className="text-[9px] bg-yellow-900/60 text-yellow-200 border border-yellow-700/50 px-1.5 py-0.5 rounded font-semibold hover:bg-yellow-800 transition">Kick</button>
                      <button onClick={(e) => { e.stopPropagation(); handleMemberAction(m.id, 'ban'); }} className="text-[9px] bg-red-900/60 text-red-200 border border-red-700/50 px-1.5 py-0.5 rounded font-semibold hover:bg-red-800 transition">Ban</button>
                      {room?.customRoles && room.customRoles.length > 0 && (
                        <select 
                          className="text-[9px] bg-[#1a1d2d] text-brand-300 border border-white/10 px-1 rounded outline-none ml-1 cursor-pointer"
                          value={roleId || ''}
                          onChange={(e) => {
                            e.stopPropagation();
                            if (e.target.value) handleAssignCustomRole(m.id, e.target.value);
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <option value="">Assign Role...</option>
                          {room.customRoles.map((r: any) => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      )}
                    </>
                  )}
                  {room?.ownerId === user.id && !room?.admins?.includes(m.id) && (
                    <button onClick={(e) => { e.stopPropagation(); handleMemberAction(m.id, 'promote_admin'); }} className="text-[9px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-semibold hover:bg-blue-800 transition">Admin</button>
                  )}
                </div>
              )}
            </div>
            
            <div className="text-[13px] text-gray-300/80 truncate w-40 mt-0.5">
              {presenceUsers[m.id]?.isListening ? (
                <div className="flex items-center gap-1 text-[#1DB954]" title={`Listening to ${presenceUsers[m.id].spotifyTrackName} by ${presenceUsers[m.id].spotifyArtist}`}>
                  <i className="fa-brands fa-spotify"></i>
                  <span className="truncate">Listening to {presenceUsers[m.id].spotifyTrackName}</span>
                </div>
              ) : (presenceUsers[m.id]?.customStatusText 
                ? presenceUsers[m.id].customStatusText 
                : (isOffline ? 'Offline' : (statusColorClass.includes('away') ? 'Away' : (statusColorClass.includes('dnd') ? 'Do Not Disturb' : 'Online'))))}
            </div>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden text-sm selection:bg-brand selection:text-white bg-[#0f111a] text-[#e2e8f0] font-sans antialiased">
      
      {/* Sidebar Backdrop for Mobile */}
      {showMobileSidebar && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden cursor-pointer"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Main Workspace layout wrapper (excluding footer) */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">

      {/* Left Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-[#151723] flex flex-col border-r border-white/5 shrink-0 text-left transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 md:flex md:z-0
        ${showMobileSidebar ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
          <div className="flex items-center gap-2 text-brand-400 font-semibold text-xl tracking-tight cursor-pointer" onClick={() => navigate('/dashboard')}>
            <img src="/chat.png" alt="Logo" className="w-8 h-8 object-contain" />
            <img src="/name.png" alt="SyncStream" className="h-7 w-32 object-contain shrink-0" />
          </div>
          <button 
            onClick={() => setShowMobileSidebar(false)}
            className="md:hidden p-1 text-text-muted hover:text-white hover:bg-white/10 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-hide">
          <ul className="space-y-1.5">
            <li>
              <button onClick={() => navigate('/dashboard')} className="w-full flex items-center gap-3 px-3 py-2 text-base font-medium rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left group">
                <img src="/home_logo.png" alt="Home" className="w-5 h-5 object-contain scale-[1.35] opacity-80 group-hover:opacity-100 transition-all" />
                Home
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/rooms')} className="w-full flex items-center gap-3 px-3 py-2 text-base font-medium rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left group">
                <img src="/chat.png" alt="Rooms" className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
                Rooms Feed
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-3 px-3 py-2 text-base font-medium rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left group">
                <img src="/person_logo.png" alt="Profile" className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
                My Profile
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/friends')} className="w-full flex items-center gap-3 px-3 py-2 text-base font-medium rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left group">
                <img src="/friends_logo.png" alt="Friends" className="w-5 h-5 object-contain scale-[1.35] opacity-80 group-hover:opacity-100 transition-all" />
                Friends
              </button>
            </li>
          </ul>

          <VoiceLoungeSidebarSection
            voiceRooms={rooms.filter((r: any) => (r.isVoiceChannel || r.voiceChannel) && !(r.isDirectMessage || r.directMessage))}
            activeChatRoomId={roomId}
            presenceUsers={presenceUsers}
            onOpenCreateModal={onOpenCreateModal}
            onOpenRoomChat={(targetRoomId) => navigate(`/rooms/${targetRoomId}`)}
          />

          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <h3 className="text-[13px] font-semibold text-gray-300/90 tracking-wider">ROOMS</h3>
              <button onClick={onOpenCreateModal} className="text-text-muted hover:text-white transition-colors">
                <svg fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg"><line x1="12" x2="12" y1="5" y2="19"></line><line x1="5" x2="19" y1="12" y2="12"></line></svg>
              </button>
            </div>
            <ul className="space-y-0.5">
              {rooms
                .filter((r: any) => !(r.isVoiceChannel || r.voiceChannel) || (r.isDirectMessage || r.directMessage))
                .map((r: any) => {
                const isActive = r.id === roomId;
                const unreadCount = unreadRoomCounts[r.id] || 0;
                const hasMention = notifications.some(n => !n.read && n.referenceId === r.id && n.type === 'MENTION');
                return (
                  <li key={r.id}>
                    <button 
                      onClick={() => navigate(`/rooms/${r.id}`)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-[15px] rounded-lg transition-colors text-left ${
                        isActive ? 'bg-[#4c1d95]/45 text-white font-semibold' : 'text-gray-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {r.isDirectMessage ? (
                          r.otherUserAvatar ? (
                            <img src={r.otherUserAvatar} alt="Avatar" className="w-5 h-5 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center text-[10px] text-[#8b5cf6] shrink-0 font-bold">
                              {r.otherUsername ? r.otherUsername.slice(0, 1).toUpperCase() : r.name.replace('DM-', '').slice(0,2).toUpperCase()}
                            </div>
                          )
                        ) : (
                          <span className="text-lg opacity-60 font-light">#</span>
                        )}
                        <span className={`truncate ${unreadCount > 0 && !isActive ? 'text-white font-semibold' : ''}`}>{r.isDirectMessage ? (r.otherUsername || 'DM Chat') : r.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {hasMention && <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>}
                        {!isActive && unreadCount > 0 && (
                          <span className="bg-[#8b5cf6] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Persistent Voice Lounge Controls Dock */}
        <VoiceLoungeDock variant="sidebar" />

        {/* Profile Info block */}
        <div className="p-4 border-t border-obsidian-700 mt-auto flex items-center justify-between cursor-pointer hover:bg-obsidian-700 transition-colors" onClick={() => navigate('/profile')}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full border border-obsidian-600 bg-obsidian-750 flex items-center justify-center text-xl select-none shrink-0 aspect-square">
                {getAvatarForUser(user ? user.username : 'User', presenceUsers)}
              </div>
              <div className="absolute bottom-0 right-0 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-obsidian-900"></span>
              </div>
            </div>
            <div>
              <p className="text-base font-semibold text-white">{user ? user.username : 'User'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="relative flex h-2 w-2">
                  <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                    user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                    user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-400' :
                    'bg-green-400 animate-ping'
                  }`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${
                    user && presenceUsers[user.id]?.status === 'OFFLINE' ? 'bg-status-offline' :
                    user && presenceUsers[user.id]?.status === 'AWAY' ? 'bg-status-away' :
                    user && presenceUsers[user.id]?.status === 'DO_NOT_DISTURB' ? 'bg-red-500' :
                    'bg-green-500'
                  }`}></span>
                </div>
                <p className={`text-[13px] truncate ${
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

      {/* Main Chat Area */}
      <main 
        className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0f111a] relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragging && (
          <div className="absolute inset-0 z-50 bg-brand-500/10 backdrop-blur-sm border-2 border-dashed border-brand-500 rounded-lg flex items-center justify-center pointer-events-none">
            <div className="bg-[#1f2233] p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-200">
              <div className="w-16 h-16 bg-brand-500/20 rounded-full flex items-center justify-center text-brand-400 text-3xl shrink-0 aspect-square">
                <i className="fa-solid fa-cloud-arrow-up"></i>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-white mb-1">Drop to upload</h3>
                <p className="text-text-muted text-sm">Share files with the room instantly</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Chat Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-[#151723]/50 backdrop-blur-sm z-10 shrink-0">
          <div className="flex items-center gap-3 text-left">
            <button 
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden p-2 text-text-muted hover:text-white hover:bg-white/5 rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Open Sidebar"
            >
              <i className="fa-solid fa-bars text-lg"></i>
            </button>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                {room?.isDirectMessage ? (
                  room?.otherUserAvatar ? (
                    <img src={room.otherUserAvatar} alt="Avatar" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <span className="text-xl text-text-muted">@</span>
                  )
                ) : (
                  <span className="text-xl text-text-muted">#</span>
                )}
                <h1 className="text-lg font-semibold text-white">
                  {room ? (room.isDirectMessage ? room.otherUsername || room.name.replace('DM-', '').replace(user?.id || '', '').replace('-', '') || 'Direct Message' : room.name) : 'developers'}
                </h1>
                {room?.isDirectMessage && (
                  <div className="flex items-center gap-1.5 ml-2 text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full select-none" title="Messages and files in this chat are end-to-end encrypted">
                    <i className="fa-solid fa-lock text-[9px]"></i>
                    E2EE
                  </div>
                )}
                <button 
                  onClick={() => setIsFavorite(!isFavorite)}
                  className={`transition-all hover:scale-115 active:scale-90 cursor-pointer ${
                    isFavorite ? 'text-amber-400' : 'text-text-muted hover:text-brand-400'
                  }`}
                >
                  <svg fill={isFavorite ? 'currentColor' : 'none'} height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                </button>
              </div>
              {!room?.isDirectMessage && (
                <span className="text-xs text-text-muted">{room?.description || 'Development discussions & updates'}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-[#94a3b8]">
            <div className="flex items-center -space-x-2">
              {onlineMembers.slice(0, 4).map((m) => (
                <div key={m.id} className="w-7 h-7 rounded-full border-2 border-[#0f111a] bg-[#334155] flex items-center justify-center text-sm select-none shrink-0 aspect-square" title={m.username}>
                  {getAvatarForUser(m.username, presenceUsers)}
                </div>
              ))}
              {onlineMembers.length > 4 && (
                <div className="w-7 h-7 rounded-full border-2 border-[#0f111a] bg-[#1a1d2d] flex items-center justify-center text-[10px] text-text-muted font-medium select-none shrink-0 aspect-square">
                  +{onlineMembers.length - 4}
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-1 border-l border-white/5 pl-4 shrink-0">

              <div className="relative">
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={async (e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (val.trim()) {
                      setIsSearching(true);
                      try {
                        const response = await api.get(`/api/rooms/${roomId}/messages/search?q=${val}`);
                        setSearchResults(response.data.content);
                      } catch (err) {
                        console.error('Search failed', err);
                      }
                    } else {
                      setIsSearching(false);
                      setSearchResults([]);
                    }
                  }}
                  className="bg-black/20 border border-white/5 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-text-muted focus:outline-none focus:border-brand-500/50 w-32 focus:w-48 transition-all"
                />
                <i className="fa-solid fa-magnifying-glass text-xs absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"></i>
              </div>
              <button 
                onClick={() => setPinnedClosed(!pinnedClosed)}
                className={`p-1.5 hover:bg-white/5 hover:text-white rounded-lg transition-all hover:scale-115 active:scale-90 cursor-pointer ${!pinnedClosed ? 'text-[#a78bfa]' : ''}`}
                title="Pinned Messages"
              >
                <i className="fa-solid fa-thumbtack text-xs"></i>
              </button>
              <button 
                onClick={() => setShowMembersSidebar(!showMembersSidebar)}
                className={`p-1.5 hover:bg-white/5 hover:text-white rounded-lg transition-all hover:scale-115 active:scale-90 cursor-pointer ${showMembersSidebar ? 'text-[#a78bfa]' : ''}`}
                title="Toggle Members Panel"
              >
                <i className="fa-solid fa-users text-xs"></i>
              </button>
              
              <button 
                onClick={() => setActiveView(prev => prev === 'chat' ? 'whiteboard' : 'chat')}
                className={`p-1.5 hover:bg-white/5 hover:text-white rounded-lg transition-all hover:scale-115 active:scale-90 cursor-pointer ${activeView === 'whiteboard' ? 'text-[#a78bfa]' : ''}`}
                title="Toggle Whiteboard"
              >
                <i className="fa-solid fa-palette text-xs"></i>
              </button>
              <button
                onClick={() => setActiveView(prev => prev === 'skribbl' ? 'chat' : 'skribbl')}
                className={`p-1.5 hover:bg-white/5 hover:text-white rounded-lg transition-all hover:scale-115 active:scale-90 cursor-pointer ${activeView === 'skribbl' ? 'text-sky-400' : ''}`}
                title="Toggle Skribbl (skribbl.io)"
              >
                <i className="fa-solid fa-paintbrush text-xs"></i>
              </button>
              
              {/* WebRTC Video Call Button */}
              {!inCall && (
                <button 
                  onClick={() => startCall(false)}
                  className="px-3 py-1.5 bg-[#8b5cf6]/20 hover:bg-[#8b5cf6]/30 text-[#a78bfa] hover:text-white rounded-lg transition-all hover:scale-105 active:scale-95 cursor-pointer text-xs font-semibold flex items-center gap-1.5 border border-[#8b5cf6]/30"
                >
                  <i className="fa-solid fa-video"></i>
                  Join Call
                </button>
              )}

              <button 
                onClick={() => setShowRoomDetails(true)}
                className="p-1.5 hover:bg-white/5 hover:text-white rounded-lg transition-all hover:scale-115 active:scale-90 cursor-pointer" 
                title="More Options"
              >
                <i className="fa-solid fa-ellipsis-vertical text-xs"></i>
              </button>
            </div>
          </div>
        </header>
 
        {/* Scrollable wrapper when Whiteboard or Skribbl is active (especially during a video call) */}
        <div className={activeView !== 'chat' ? 'flex-1 min-h-0 overflow-y-auto flex flex-col' : 'flex-1 min-h-0 flex flex-col overflow-hidden'}>

        {/* WebRTC Video Grid (Always rendered for voice channels, conditionally for text channels) */}
        {(inCall || room?.isVoiceChannel) && (
          <div className={room?.isVoiceChannel && activeView === 'chat' ? "flex-1 w-full h-full p-6 flex flex-col items-center justify-center relative bg-[#0f111a] overflow-y-auto" : "shrink-0"}>
            {room?.isVoiceChannel && !inCall && activeView === 'chat' && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                <div className="w-20 h-20 bg-brand-500/20 rounded-full flex items-center justify-center text-brand-400 text-3xl shrink-0 aspect-square mb-2 shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                  <i className="fa-solid fa-volume-high"></i>
                </div>
                <h2 className="text-2xl font-bold text-white">Voice Channel</h2>
                <p className="text-text-muted">Click below to connect to the audio channel.</p>
                <button 
                  onClick={() => startCall(true)}
                  className="mt-4 px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all shadow-[0_0_15px_rgba(139,92,246,0.5)] font-semibold"
                >
                  <i className="fa-solid fa-phone mr-2"></i> Connect
                </button>
              </div>
            )}
            
            {inCall && (
              <div className={room?.isVoiceChannel && activeView === 'chat' ? "w-full max-w-6xl h-full flex flex-col" : "w-full"}>
                <VideoGrid
                  localStream={localStream}
                  remoteStreams={remoteStreams}
                  isMicOn={isMicOn}
                  isVideoOn={isVideoOn}
                  isScreenSharing={isScreenSharing}
                  toggleMic={toggleMic}
                  toggleVideo={toggleVideo}
                  toggleScreenShare={toggleScreenShare}
                  leaveCall={leaveCall}
                  presenceUsers={presenceUsers}
                  currentUsername={user?.username || 'You'}
                  compact={activeView !== 'chat'}
                />
              </div>
            )}
          </div>
        )}

        {/* Hide Text Chat elements if it's a Voice Channel */}
        {!room?.isVoiceChannel && activeView === 'chat' && (
          <>

        {/* Pinned Message */}
        {!pinnedClosed && pinnedMessages.length > 0 && (
          <div className="px-6 py-2 shrink-0 animate-scale-in">
            <div className="bg-[#1f2233] rounded-xl p-3 flex items-center justify-between text-sm border border-white/5 text-left hover:border-[#a78bfa]/20 transition-all hover:scale-[1.01] active:scale-[0.99] duration-300">
              <div className="flex items-center gap-3">
                <svg className="text-brand-400 text-[#a78bfa] shrink-0" fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><line x1="12" x2="12" y1="17" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.68V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3v4.68a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path></svg>
                <div className="flex flex-col min-w-0">
                  <span className="text-[#a78bfa] font-medium text-xs">Pinned by {pinnedMessages[0].senderName || 'User'}</span>
                  <span className="text-text-muted text-xs truncate max-w-lg line-clamp-1 prose prose-invert prose-p:my-0 prose-p:inline prose-a:text-[#a78bfa]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{pinnedMessages[0].content}</ReactMarkdown>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button onClick={() => setPinnedClosed(true)} className="text-text-muted hover:text-white transition-all hover:scale-115 active:scale-90 cursor-pointer">
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}



        {/* Chat Message Logs */}
        <div 
          className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6 scrollbar-thin relative"
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragging) setIsDragging(true);
          }}
        >
          {isDragging && (
            <div 
              className="absolute inset-4 bg-[#8b5cf6]/10 backdrop-blur-sm z-50 flex items-center justify-center border-2 border-dashed border-[#8b5cf6] rounded-2xl transition-all"
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  setSelectedFile(e.dataTransfer.files[0]);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <div className="flex flex-col items-center gap-4 text-[#8b5cf6] pointer-events-none">
                <div className="w-20 h-20 bg-[#8b5cf6]/20 rounded-full flex items-center justify-center shrink-0 aspect-square">
                  <i className="fa-solid fa-cloud-arrow-up text-4xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-white">Drop file to attach</h3>
                <p className="text-sm text-[#a78bfa]">Share images, videos, or documents</p>
              </div>
            </div>
          )}
          
          {isSearching ? (
            <div className="absolute inset-0 bg-[#0f111a]/95 backdrop-blur-sm z-20 overflow-y-auto px-6 py-4 flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-brand-400 mb-2">Search Results ({searchResults.length})</h3>
              {searchResults.length === 0 ? (
                <div className="text-text-muted text-sm text-center mt-10">No messages found for "{searchQuery}"</div>
              ) : (
                searchResults.map((msg: any) => (
                  <div key={msg.id} className="bg-[#1f2233] p-4 rounded-xl border border-white/5 flex gap-4 text-left">
                    <div className="w-8 h-8 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center text-sm shrink-0 aspect-square">
                      {getAvatarForUser(msg.senderName || 'US', presenceUsers)}
                    </div>
                    <div>
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-semibold text-[#f8fafc] text-sm">{msg.senderName}</span>
                        <span className="text-[10px] text-text-muted font-medium">{formatTime(msg.createdAt)}</span>
                      </div>
                      <div className="text-sm text-gray-300 bg-white/5 px-2.5 py-1.5 rounded inline-block prose prose-invert prose-sm max-w-none prose-p:my-0 prose-a:text-[#a78bfa] prose-code:text-[#a78bfa] prose-code:bg-[#8b5cf6]/10 prose-code:px-1 prose-code:rounded">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{msg.content}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : null}

          <div ref={feedStartRef} className="w-full h-1 shrink-0" />
          
          <div className="flex-1 min-h-0 relative w-full h-full pb-4">
            <Virtuoso
              ref={virtuosoRef}
              data={roomMessages}
              initialTopMostItemIndex={roomMessages.length > 0 ? roomMessages.length - 1 : 0}
              followOutput="smooth"
              alignToBottom
              className="scrollbar-thin"
              style={{ height: '100%', width: '100%' }}
              atBottomStateChange={(atBottom) => {
                isAtBottomRef.current = atBottom;
                setIsAtBottom(atBottom);
                if (atBottom) {
                  setNewMessagesBelowCount(0);
                }
                if (atBottom && roomId && roomMessages.length > 0 && user) {
                  const lastMsg = roomMessages[roomMessages.length - 1];
                  const myLastRead = readReceipts[roomId]?.[user.id]?.messageId;
                  if (lastMsg.id && lastMsg.id !== myLastRead) {
                    sendReadReceipt(roomId, lastMsg.id);
                  }
                  const roomMentions = notifications.filter(n => !n.read && n.referenceId === roomId && n.type === 'MENTION');
                  roomMentions.forEach(n => markNotificationAsRead(n.id));
                }
              }}
              itemContent={(idx, msg: any) => {
                const isMention = msg.content?.includes(`@${user?.username}`);
                const isNewest = idx === roomMessages.length - 1;
                return (
                  <motion.div 
                    initial={isNewest ? { opacity: 0, y: 15 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="w-full mb-2"
                  >
                    <React.Fragment key={msg.id || msg.sequenceNumber}>
                      {idx === roomMessages.length - 2 && roomMessages.length > 2 && (
                  <div className="flex items-center my-2 shrink-0 w-full select-none">
                    <div className="flex-grow h-px bg-purple-500/20"></div>
                    <span className="mx-4 text-[9px] font-bold tracking-widest text-[#a78bfa] uppercase bg-[#0f111a] px-2">New Messages</span>
                    <div className="flex-grow h-px bg-purple-500/20"></div>
                  </div>
                )}
                <div className="flex gap-4 group text-left relative">
                  <div 
                    className="w-10 h-10 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center text-xl shrink-0 select-none mt-1 cursor-pointer aspect-square"
                    onClick={(e) => handleAvatarClick(msg.senderName || msg.sender || 'Unknown', e)}
                  >
                    {getAvatarForUser(msg.senderName || msg.sender || 'Unknown', presenceUsers)}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="font-semibold text-white text-sm">
                        {msg.senderName || msg.sender || 'Unknown'}
                        {presenceUsers[msg.senderId]?.statusEmoji && (
                          <span className="ml-1 text-sm">{presenceUsers[msg.senderId].statusEmoji}</span>
                        )}
                      </span>
                      <span className="text-[10px] text-text-muted">{formatTime(msg.createdAt || msg.timestamp)}</span>
                      {msg.isVanishMode && !msg.deleted && (
                        <VanishTimer 
                          messageId={msg.id} 
                          roomId={roomId || ''} 
                          deleteMessage={deleteMessage} 
                          senderId={msg.senderId} 
                          currentUserId={user?.id || ''} 
                        />
                      )}
                    </div>
                    {msg.parentId && (() => {
                      const parentMsg = roomMessages.find((m: any) => m.id === msg.parentId);
                      return (
                        <div className="flex items-center gap-2 mb-1.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer text-xs">
                          <div className="w-4 h-4 border-l-2 border-t-2 border-white/20 rounded-tl mt-1 shrink-0"></div>
                          <div className="bg-white/5 border border-white/10 rounded px-2.5 py-1.5 truncate max-w-md flex-1">
                            <span className="font-semibold text-[#a78bfa] mr-2">@{parentMsg ? parentMsg.senderName : 'Unknown'}</span>
                            <span className="text-gray-300">{parentMsg ? parentMsg.content || 'Attachment' : 'Message unavailable'}</span>
                          </div>
                        </div>
                      );
                    })()}
                    {msg.deleted ? (
                      <div className="text-[13px] leading-relaxed text-gray-400 italic my-1 flex items-center gap-1.5 opacity-60">
                        <i className="fa-solid fa-ban text-[10px]"></i>
                        This message was deleted
                      </div>
                    ) : editingMessageId === msg.id ? (
                      <div className="my-2">
                        <input
                          type="text"
                          value={editInputText}
                          onChange={(e) => setEditInputText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (editInputText.trim() && editInputText !== msg.content && roomId) {
                                editMessage(roomId, msg.id, editInputText.trim());
                              }
                              setEditingMessageId(null);
                            } else if (e.key === 'Escape') {
                              setEditingMessageId(null);
                            }
                          }}
                          className="w-full bg-black/20 border border-brand-500/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:shadow-[0_0_0_1px_rgba(139,92,246,0.3)]"
                          autoFocus
                        />
                        <div className="text-[10px] text-text-muted mt-1 ml-1">
                          escape to <button onClick={() => setEditingMessageId(null)} className="text-[#a78bfa] hover:underline">cancel</button> • enter to <button onClick={() => {
                            if (editInputText.trim() && editInputText !== msg.content && roomId) {
                              editMessage(roomId, msg.id, editInputText.trim());
                            }
                            setEditingMessageId(null);
                          }} className="text-[#a78bfa] hover:underline">save</button>
                        </div>
                      </div>
                    ) : msg.messageType === 'GAME_TICTACTOE' && msg.gameData ? (
                      <TicTacToeBoard roomId={roomId as string} messageId={msg.id || msg.sequenceNumber.toString()} gameData={msg.gameData} />
                    ) : msg.messageType === 'POLL' && msg.pollData ? (
                      <div className="bg-[#1f2233] border border-white/10 rounded-2xl p-5 mt-1 min-w-[320px] max-w-md w-full text-left relative overflow-hidden">
                        {/* Poll Header */}
                        <div className="flex items-center gap-2 mb-4 text-[#a78bfa] text-xs font-semibold uppercase tracking-wider">
                          <i className="fa-solid fa-chart-simple"></i>
                          Poll {msg.pollData.multipleChoice ? '(Multiple Choice)' : ''}
                        </div>
                        <h4 className="text-white text-base font-medium mb-5">{msg.pollData.question}</h4>
                        
                        {/* Options */}
                        <div className="space-y-3">
                          {msg.pollData.options.map((option: string, index: number) => {
                            const optionVotes = msg.pollData?.votes?.[index.toString()] || msg.pollData?.votes?.[index] || [];
                            const totalVotes = Object.values(msg.pollData?.votes || {}).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0) as number;
                            const percentage = totalVotes === 0 ? 0 : Math.round((optionVotes.length / totalVotes) * 100);
                            const hasVoted = optionVotes.includes(user?.id || user?.username || '');

                            return (
                              <div key={index} className={`relative group ${msg.id ? 'cursor-pointer' : 'cursor-wait opacity-70'}`} onClick={() => roomId && msg.id && sendPollVote(roomId, msg.id, index)}>
                                <div className={`relative z-10 flex items-center justify-between p-3 rounded-xl border transition-all ${hasVoted ? 'border-[#8b5cf6] bg-[#8b5cf6]/10' : 'border-white/10 hover:border-white/20 bg-black/20'}`}>
                                  <div className="flex items-center gap-3">
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${hasVoted ? 'border-[#8b5cf6] bg-[#8b5cf6]' : 'border-white/20'}`}>
                                      {hasVoted && <i className="fa-solid fa-check text-white text-[10px]"></i>}
                                    </div>
                                    <span className={`text-sm font-medium ${hasVoted ? 'text-white' : 'text-gray-300'}`}>{option}</span>
                                  </div>
                                  {totalVotes > 0 && (
                                    <span className="text-xs font-bold text-white/70">{percentage}%</span>
                                  )}
                                </div>
                                
                                {/* Progress Bar */}
                                {totalVotes > 0 && (
                                  <div 
                                    className={`absolute left-0 top-0 bottom-0 rounded-xl transition-all duration-500 ease-out opacity-20 ${hasVoted ? 'bg-[#8b5cf6]' : 'bg-white/30'}`}
                                    style={{ width: `${percentage}%` }}
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-4 text-xs text-text-muted flex justify-between items-center">
                          <span>{Object.values(msg.pollData?.votes || {}).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0) as number} total votes</span>
                        </div>
                      </div>
                    ) : (
                      <div className={`text-[15px] leading-relaxed text-gray-200 prose prose-invert max-w-none prose-p:my-1 prose-a:text-[#a78bfa] prose-code:text-[#a78bfa] prose-code:bg-[#8b5cf6]/10 prose-code:px-1 prose-code:rounded prose-pre:bg-[#1f2233] prose-pre:border prose-pre:border-white/10 ${isMention ? 'bg-[#7c3aed]/15 border border-[#7c3aed]/20 rounded px-2.5 py-1.5 w-fit my-1' : ''}`}>
                        {msg.content?.startsWith('E2EE:') ? (
                          <>
                            <span className="text-[#8b5cf6] mr-2" title="End-to-End Encrypted">🔒</span>
                            <ReactMarkdown 
                              remarkPlugins={[remarkGfm]}
                              components={markdownComponents}
                            >
                              {parseEmojis((decryptedMessages[msg.id || msg.sequenceNumber] || 'Decrypting...').replace(/@([a-zA-Z0-9_]+)/g, '[@$1](#mention-$1)'))}
                            </ReactMarkdown>
                          </>
                        ) : (
                          <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={markdownComponents}
                          >
                            {parseEmojis((msg.content || '').replace(/@([a-zA-Z0-9_]+)/g, '[@$1](#mention-$1)'))}
                          </ReactMarkdown>
                        )}
                        {msg.editedAt && <span className="text-[10px] text-gray-500 ml-2 italic select-none">(edited)</span>}
                      </div>
                    )}

                    {/* Interactive Skribbl Invite Card */}
                    {!msg.deleted && !msg.content?.startsWith('E2EE:') && (() => {
                      const skribblLink = extractSkribblUrl(msg.content);
                      if (!skribblLink) return null;
                      return (
                        <div className="mt-2 max-w-md rounded-2xl border border-sky-400/25 bg-[#1f2233] p-4 shadow-xl text-left">
                          <div className="flex items-center justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                                <i className="fa-solid fa-paintbrush"></i>
                              </div>
                              <div>
                                <div className="text-sm font-bold text-white">Skribbl.io • Draw &amp; Guess</div>
                                <div className="text-[11px] text-gray-400 truncate max-w-[230px]">{skribblLink}</div>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSkribblUrl(skribblLink);
                                setActiveView('skribbl');
                              }}
                              className="flex-1 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#0f111a] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <i className="fa-solid fa-play"></i>
                              <span>Play in SyncStream</span>
                            </button>
                            <a
                              href={skribblLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                            >
                              <span>Open</span>
                              <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                            </a>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Link Previews */}
                    {msg.linkPreviews && msg.linkPreviews.length > 0 && !msg.deleted && !extractSkribblUrl(msg.content) && (
                      <div className="flex flex-col gap-2 mt-2">
                        {msg.linkPreviews.map((preview: any, idx: number) => (
                          <LinkPreviewCard key={idx} preview={preview} />
                        ))}
                      </div>
                    )}
                    
                    {msg.attachmentId && (
                      <div className="mt-2 max-w-sm rounded-lg overflow-hidden border border-white/10 bg-[#1f2233]">
                        {msg.content?.startsWith('E2EE:') && sharedSecret ? (
                          <E2EEAttachment 
                            attachmentId={msg.attachmentId}
                            fileName={msg.fileName}
                            fileSize={msg.fileSize}
                            fileType={msg.fileType}
                            messageType={msg.messageType}
                            sharedSecret={sharedSecret}
                          />
                        ) : msg.messageType === 'IMAGE' ? (
                          <img 
                            src={fileService.getFileUrl(msg.attachmentId)} 
                            alt={msg.fileName} 
                            className="w-full h-auto max-h-60 object-contain bg-black/20 cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => {
                              const idx = galleryImages.findIndex(img => img.id === (msg.id || msg.sequenceNumber));
                              if (idx !== -1) {
                                setGalleryInitialIndex(idx);
                                setGalleryOpen(true);
                              }
                            }}
                          />
                        ) : msg.messageType === 'AUDIO' ? (
                          <div className="p-3 bg-white/5 rounded-lg flex flex-col gap-2 min-w-[250px]">
                            <div className="flex items-center gap-2 text-xs text-brand-400 font-semibold mb-1">
                              <i className="fa-solid fa-microphone"></i> Voice Message
                            </div>
                            <audio 
                              controls 
                              preload="metadata"
                              style={{ colorScheme: 'dark' }}
                              src={fileService.getFileUrl(msg.attachmentId)}
                              className="w-full h-9 outline-none rounded-lg"
                            />
                          </div>
                        ) : (
                          <a 
                            href={fileService.getFileUrl(msg.attachmentId)} 
                            download={msg.fileName}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 hover:bg-white/5 transition-colors"
                          >
                            <div className="w-10 h-10 rounded bg-[#8b5cf6]/20 text-[#a78bfa] flex items-center justify-center shrink-0">
                              <i className="fa-solid fa-file"></i>
                            </div>
                            <div className="min-w-0 flex-1 text-left">
                              <div className="text-sm font-medium text-white truncate">{msg.fileName}</div>
                              <div className="text-xs text-text-muted">{msg.fileSize ? (msg.fileSize / 1024).toFixed(1) + ' KB' : 'Unknown size'}</div>
                            </div>
                            <div className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-white shrink-0 aspect-square">
                              <i className="fa-solid fa-download"></i>
                            </div>
                          </a>
                        )}
                      </div>
                    )}
                    
                    {/* Reactions */}
                    <div className="flex gap-2 mt-2 items-center flex-wrap">
                      {Object.entries(msg.reactions || {}).map(([emoji, users]: [string, any]) => {
                        const userList = users as string[];
                        const count = userList.length;
                        if (count === 0) return null;
                        const active = userList.includes(user?.username || '');
                        return (
                          <button 
                            key={emoji}
                            onClick={() => handleAddReaction(msg, emoji)}
                            className={`flex items-center gap-1.5 border rounded-full px-2.5 py-1 text-xs transition-colors ${
                              active 
                                ? 'bg-[#8b5cf6]/20 border-[#8b5cf6] text-white' 
                                : 'bg-[#1f2233] border-white/10 hover:border-white/20 text-text-muted'
                            }`}
                            title={userList.join(', ')}
                          >
                            <span>{emoji}</span>
                            <span>{count}</span>
                          </button>
                        );
                      })}
                      {/* Quick Reactions */}
                      <div className="flex items-center bg-[#151723] border border-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity overflow-hidden shadow-lg ml-2">
                        <div className="flex items-center px-1 border-r border-white/5 bg-[#0f111a]">
                          <i className="fa-regular fa-face-smile text-text-muted text-xs mx-1"></i>
                        </div>
                        <button 
                          onClick={() => handleAddReaction(msg, '👍')}
                          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 transition-colors text-text-muted hover:text-white"
                          title="Thumbs Up"
                        >
                          👍
                        </button>
                        <button 
                          onClick={() => handleAddReaction(msg, '❤️')}
                          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 transition-colors text-text-muted hover:text-white"
                          title="Heart"
                        >
                          ❤️
                        </button>
                        <button 
                          onClick={() => handleAddReaction(msg, '😂')}
                          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 transition-colors text-text-muted hover:text-white"
                          title="Laugh"
                        >
                          😂
                        </button>
                        <button 
                          onClick={() => handleAddReaction(msg, '🔥')}
                          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 transition-colors text-text-muted hover:text-white"
                          title="Fire"
                        >
                          🔥
                        </button>
                      </div>
                      <button 
                        onClick={() => handleReplyClick(msg)}
                        className="flex items-center gap-1.5 px-2 py-1 bg-transparent border border-transparent rounded-lg hover:bg-[#1f2233] hover:border-white/10 transition-colors text-text-muted opacity-0 group-hover:opacity-100 text-xs font-medium"
                      >
                        <svg fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><polyline points="9 17 4 12 9 7"></polyline><path d="M20 18v-2a4 4 0 0 0-4-4H4"></path></svg>
                        Reply
                      </button>
                    </div>
                    
                    {/* Thread Indicator */}
                    {msg.replyCount > 0 && (
                      <div 
                        onClick={() => setSelectedThreadMsg(msg)}
                        className="mt-2 flex items-center gap-2 group/thread cursor-pointer w-fit"
                      >
                        <div className="flex items-center gap-1 text-xs font-semibold text-brand-400 bg-brand-500/10 px-2.5 py-1 rounded-lg border border-brand-500/20 group-hover/thread:bg-brand-500/20 transition-colors">
                          <i className="fa-solid fa-reply fa-flip-horizontal"></i>
                          {msg.replyCount} {msg.replyCount === 1 ? 'reply' : 'replies'}
                        </div>
                        {msg.lastReplyAt && (
                          <div className="text-[10px] text-text-muted group-hover/thread:text-gray-300 transition-colors">
                            Last reply {new Date(msg.lastReplyAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Read Receipts */}
                    {(() => {
                      if (!roomId) return null;
                      const readers = Object.entries(readReceipts[roomId] || {})
                        .filter(([uId, data]) => data.messageId === msg.id && uId !== user?.id)
                        .map(([uId, data]) => ({ uId, username: data.username }));
                      
                      if (readers.length === 0) return null;
                      
                      return (
                        <div className="flex items-center justify-end mt-1 gap-0.5 pr-2">
                          {readers.map((r, i) => (
                            <div 
                              key={r.uId} 
                              className="w-4 h-4 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center overflow-hidden border border-[#0f111a] -ml-1.5 first:ml-0 z-[1] text-[10px]" 
                              style={{ zIndex: readers.length - i }}
                              title={`Read by ${r.username}`}
                            >
                              {getAvatarForUser(r.username, presenceUsers)}
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* View Replies Button */}
                    {msg.replyCount > 0 && (
                      <div className="mt-2 flex">
                        <button
                          onClick={() => handleViewThreadClick(msg)}
                          className="flex items-center gap-2 text-xs font-medium text-[#a78bfa] hover:text-[#8b5cf6] transition-colors py-1 px-2 rounded hover:bg-[#8b5cf6]/10"
                        >
                          <i className="fa-solid fa-comments"></i>
                          {msg.replyCount} {msg.replyCount === 1 ? 'reply' : 'replies'}
                          {msg.lastReplyAt && (
                            <span className="text-text-muted font-normal ml-1">
                              • Last reply {new Date(msg.lastReplyAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {/* Message Action Menu */}
                  <div className="absolute right-0 -top-4 bg-[#1f2233] border border-white/10 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                    <button 
                      onClick={async () => {
                        try {
                          await api.post(`/api/rooms/${roomId}/messages/${msg.id}/pin`, { pinned: !msg.pinned });
                          if (roomId) updateMessage(roomId, msg.id, { pinned: !msg.pinned });
                          if (!msg.pinned) {
                            setPinnedMessages(prev => [msg, ...prev]);
                            setPinnedClosed(false);
                          } else {
                            setPinnedMessages(prev => prev.filter(m => m.id !== msg.id));
                          }
                        } catch (e) { console.error('Failed to pin', e); }
                      }}
                      className="p-1.5 text-text-muted hover:text-white hover:bg-white/5 transition-colors cursor-pointer" 
                      title={msg.pinned ? "Unpin message" : "Pin message"}
                    >
                      <i className={`fa-solid fa-thumbtack text-xs ${msg.pinned ? 'text-brand-400' : ''}`}></i>
                    </button>
                    <button onClick={() => handleReplyClick(msg)} className="p-1.5 text-text-muted hover:text-white hover:bg-white/5 transition-colors cursor-pointer" title="Reply in thread">
                      <i className="fa-solid fa-reply text-xs"></i>
                    </button>
                    {!msg.deleted && msg.senderId === user?.id && (
                        <button 
                          onClick={() => {
                            setEditingMessageId(msg.id);
                            setEditInputText(msg.content);
                          }}
                          className="p-1.5 text-text-muted hover:text-white hover:bg-white/5 transition-colors cursor-pointer" 
                          title="Edit message"
                        >
                          <i className="fa-solid fa-pen text-xs"></i>
                        </button>
                    )}
                    {!msg.deleted && (msg.senderId === user?.id || room?.ownerId === user?.id || room?.admins?.includes(user?.id || '') || room?.moderators?.includes(user?.id || '')) && (
                        <button 
                          onClick={() => {
                            if (window.confirm('Are you sure you want to delete this message?') && roomId) {
                              deleteMessage(roomId, msg.id);
                            }
                          }}
                          className="p-1.5 text-red-500/70 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer" 
                          title="Delete message"
                        >
                          <i className="fa-solid fa-trash text-xs"></i>
                        </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(msg.content || msg.fileName || '');
                        addToast('Message copied to clipboard', 'success');
                      }}
                      className="p-1.5 text-text-muted hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                      title="Copy message"
                    >
                      <i className="fa-solid fa-copy text-xs"></i>
                    </button>
                  </div>
                </div>
              </React.Fragment>
                  </motion.div>
                );
              }}
            />
            {!isAtBottom && roomMessages.length > 0 && (
              <button
                type="button"
                onClick={scrollToLatest}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold shadow-lg shadow-purple-900/40 border border-white/15 transition-all cursor-pointer animate-fade-in"
              >
                <i className="fa-solid fa-arrow-down text-[10px]"></i>
                <span>
                  {newMessagesBelowCount > 0
                    ? `${newMessagesBelowCount} new ${newMessagesBelowCount === 1 ? 'message' : 'messages'}`
                    : 'Jump to latest'}
                </span>
              </button>
            )}
          </div>
          
          {roomMessages.length === 0 && (
            <div className="my-auto text-center space-y-2">
              <span className="text-3xl">👋</span>
              <h4 className="font-bold text-white text-base">Welcome to #{room?.name || 'room'}</h4>
              <p className="text-xs text-[#94a3b8] max-w-sm mx-auto">This is the start of the #{room?.name || 'room'} channel. Send a message to start collaborating!</p>
            </div>
          )}
        </div>

        {/* Typing indicator & Input composer */}
        <div className="px-6 py-4 bg-[#0f111a] shrink-0 border-t border-white/5">
          <div className="flex items-center gap-2 text-xs text-[#a78bfa] py-1.5 text-left h-6 select-none">
            {typingUsernames && typingUsernames.length > 0 && (
              <>
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-[#a78bfa] rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-[#a78bfa] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <span className="w-1.5 h-1.5 bg-[#a78bfa] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
                <span>{typingUsernames.join(', ')} {typingUsernames.length === 1 ? 'is' : 'are'} typing...</span>
              </>
            )}
          </div>

          <form onSubmit={handleSendMessage} className={`${isVanishMode ? 'bg-[#1a0f14] border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-[#1f2233] border border-white/10'} rounded-2xl flex flex-col focus-within:border-brand-500/50 focus-within:shadow-[0_0_0_1px_rgba(139,92,246,0.3)] transition-all overflow-visible relative`}>
            {selectedThreadMsg && (
              <div className="flex items-center justify-between px-4 py-2 bg-black/20 border-b border-white/5">
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-semibold text-[#a78bfa] mb-0.5">Replying to {selectedThreadMsg.senderName}</span>
                  <span className="text-xs text-gray-400 truncate">{selectedThreadMsg.content || 'Attachment'}</span>
                </div>
                <button 
                  type="button"
                  onClick={() => setSelectedThreadMsg(null)}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <i className="fa-solid fa-xmark text-sm"></i>
                </button>
              </div>
            )}
            
            {isRecording && (
              <div className="px-4 py-2.5 bg-red-500/10 border-b border-red-500/20 flex items-center justify-between gap-3 rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                  <span className="text-xs font-semibold text-red-400">
                    Recording voice message • {Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60).toString().padStart(2, '0')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelRecording}
                    className="px-2.5 py-1 rounded-lg text-xs text-gray-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors cursor-pointer"
                  >
                    Stop & Preview
                  </button>
                </div>
              </div>
            )}

            {selectedFile && (
              <div className="px-4 pt-3 flex items-center gap-3">
                {selectedFile.type.startsWith('audio/') && filePreviewUrl ? (
                  <div className="flex items-center gap-3 bg-black/30 border border-white/10 rounded-xl px-3 py-2 flex-1">
                    <i className="fa-solid fa-microphone text-[#a78bfa]"></i>
                    <audio controls preload="metadata" style={{ colorScheme: 'dark' }} src={filePreviewUrl} className="h-9 flex-1 outline-none rounded-lg" />
                    <span className="text-[11px] text-text-muted shrink-0">{(selectedFile.size / 1024).toFixed(1)} KB</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="w-6 h-6 bg-red-500/80 hover:bg-red-500 rounded-full text-white flex items-center justify-center text-xs cursor-pointer shrink-0"
                      title="Discard recording"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded bg-black/20 flex items-center justify-center relative group">
                      {selectedFile.type.startsWith('image/') && filePreviewUrl ? (
                        <img src={filePreviewUrl} alt="preview" className="w-full h-full object-cover rounded opacity-80" />
                      ) : (
                        <i className="fa-solid fa-file text-[#a78bfa] text-xl"></i>
                      )}
                      <button 
                        type="button" 
                        onClick={() => setSelectedFile(null)}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="text-xs text-text-muted truncate flex-1">
                      {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="relative flex items-center min-h-[44px]">
              <MentionAutocomplete 
                input={inputText}
                members={memberList}
                presenceUsers={presenceUsers}
                onSelect={(username) => {
                  const words = inputText.split(/\s+/);
                  words[words.length - 1] = `@${username} `;
                  setInputText(words.join(' '));
                  setTimeout(() => textareaRef.current?.focus(), 0);
                }}
              />
              {showCommandMenu && !isRecording && (
                <div className="absolute bottom-full left-0 mb-2 w-72 bg-[#1f2233]/95 backdrop-blur-md border border-[#3b4155]/50 rounded-xl shadow-2xl overflow-hidden z-50 animate-scale-in">
                  <div className="px-3 py-2 text-[10px] font-bold text-[#8b5cf6] uppercase tracking-wider border-b border-white/5 bg-black/20">
                    Slash Commands
                  </div>
                  <ul className="max-h-60 overflow-y-auto scrollbar-thin">
                    {filteredCommands.length > 0 ? (
                      filteredCommands.map((cmd, idx) => (
                        <li 
                          key={cmd.command} 
                          onClick={() => executeCommand(cmd.command)}
                          onMouseEnter={() => setSelectedCommandIndex(idx)}
                          className={`px-3 py-2.5 flex flex-col gap-0.5 cursor-pointer transition-colors ${idx === selectedCommandIndex ? 'bg-[#8b5cf6]/20' : 'hover:bg-white/5'}`}
                        >
                          <span className={`font-mono text-sm ${idx === selectedCommandIndex ? 'text-white' : 'text-brand-300'}`}>{cmd.command}</span>
                          <span className="text-xs text-text-muted">{cmd.description}</span>
                        </li>
                      ))
                    ) : (
                      <li className="px-3 py-4 text-xs text-text-muted text-center italic">No matching commands</li>
                    )}
                  </ul>
                </div>
              )}
              <textarea 
                ref={textareaRef}
                value={inputText}
                onChange={(e) => {
                  const val = e.target.value;
                  setInputText(val);
                  
                  if (val.startsWith('/')) {
                    setShowCommandMenu(true);
                    setCommandFilter(val.split(' ')[0]);
                    setSelectedCommandIndex(0);
                  } else {
                    setShowCommandMenu(false);
                  }
                }}
                onKeyDown={handleKeyPress}
                onPaste={(e) => {
                  if (e.clipboardData.files && e.clipboardData.files.length > 0) {
                    const file = e.clipboardData.files[0];
                    if (file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('application/pdf')) {
                      setSelectedFile(file);
                      e.preventDefault();
                    }
                  }
                }}
                disabled={currentUserPerms.includes('READ_ONLY')}
                className={`w-full bg-transparent border-0 text-[15px] placeholder-text-muted/70 resize-none py-3 px-4 focus:ring-0 min-h-[48px] outline-none text-white disabled:opacity-50 disabled:cursor-not-allowed ${isVanishMode ? 'text-red-100 placeholder-red-500/50 font-mono' : ''}`} 
                placeholder={currentUserPerms.includes('READ_ONLY') ? "You do not have permission to send messages." : isVanishMode ? "Vanish Mode active: Messages will self-destruct..." : "Type a message..."} 
                rows={1}
              />
            </div>
            <div className="flex items-center justify-between px-2 pb-2">
              <div className="flex items-center gap-1 text-text-muted">
                <div className="relative" ref={plusMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowPlusMenu((prev) => !prev)}
                    className={`p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer ${showPlusMenu ? 'text-[#a78bfa] bg-white/5' : ''}`}
                    title="More actions & apps"
                  >
                    <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg"><line x1="12" x2="12" y1="5" y2="19"></line><line x1="5" x2="19" y1="12" y2="12"></line></svg>
                  </button>

                  {showPlusMenu && (
                    <div className="absolute bottom-12 left-0 w-64 bg-[#1f2233] border border-white/10 rounded-2xl shadow-2xl z-50 p-2 space-y-1 animate-scale-in text-left">
                      <div className="px-2.5 py-1 text-[10px] font-bold text-[#a78bfa] uppercase tracking-wider">Quick Actions</div>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); fileInputRef.current?.click(); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-paperclip text-[#a78bfa] w-4 text-center"></i>
                        <span>Upload File or Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); setIsPollModalOpen(true); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-chart-simple text-emerald-400 w-4 text-center"></i>
                        <span>Create a Poll</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); executeCommand('/tictactoe'); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-gamepad text-amber-400 w-4 text-center"></i>
                        <span>Play Tic-Tac-Toe</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); executeCommand('/skribbl'); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-paintbrush text-sky-400 w-4 text-center"></i>
                        <span>Play Skribbl (skribbl.io)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); handleMicClick(); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-microphone text-rose-400 w-4 text-center"></i>
                        <span>{isRecording ? 'Stop Voice Recording' : 'Record Voice Message'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); setShowCustomEmojiModal(true); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-face-grin-stars text-yellow-400 w-4 text-center"></i>
                        <span>Upload Custom Emoji</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPlusMenu(false); setActiveView((prev) => prev === 'chat' ? 'whiteboard' : 'chat'); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-sm text-gray-200 transition-colors cursor-pointer"
                      >
                        <i className="fa-solid fa-palette text-purple-400 w-4 text-center"></i>
                        <span>Toggle Whiteboard</span>
                      </button>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => addToast("Rich text formatting tools: Use standard Markdown tags like **bold**, *italic*, or `code`.", 'info')}
                  type="button" 
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors font-serif font-bold text-sm cursor-pointer"
                >
                  Aa
                </button>
                <div className="relative" ref={emojiPickerRef}>
                  <button 
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    type="button" 
                    className={`p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer ${showEmojiPicker ? 'text-[#a78bfa] bg-white/5' : ''}`}
                    title="Emoji Picker"
                  >
                    <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" x2="9.01" y1="9" y2="9"></line><line x1="15" x2="15.01" y1="9" y2="9"></line></svg>
                  </button>

                  {showEmojiPicker && (
                    <div className="absolute bottom-12 left-0 w-80 bg-[#1f2233] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col h-96 animate-scale-in">
                      {/* Search Bar */}
                      <div className="p-2 bg-[#151723] border-b border-white/5 shrink-0">
                        <input
                          type="text"
                          value={emojiSearchQuery}
                          onChange={(e) => setEmojiSearchQuery(e.target.value)}
                          placeholder="Search emojis or :custom:..."
                          className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-text-muted outline-none focus:border-[#8b5cf6]"
                        />
                      </div>
                      {/* Header: Category Tabs */}
                      <div className="flex bg-[#151723] border-b border-white/5 px-1.5 py-1 justify-between shrink-0 overflow-x-auto">
                        {emojiCategories.map((cat, idx) => (
                          <button 
                            key={idx}
                            type="button"
                            onClick={() => { setSelectedEmojiCategory(idx); setEmojiSearchQuery(''); }}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg text-base hover:bg-white/5 transition-colors cursor-pointer shrink-0 ${selectedEmojiCategory === idx && !emojiSearchQuery ? 'bg-white/10 text-white' : 'text-text-muted'}`}
                            title={cat.name}
                            style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                          >
                            {cat.icon}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => { setSelectedEmojiCategory(emojiCategories.length); setEmojiSearchQuery(''); }}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg text-sm hover:bg-white/5 transition-colors cursor-pointer shrink-0 ${selectedEmojiCategory === emojiCategories.length && !emojiSearchQuery ? 'bg-[#8b5cf6]/30 text-[#a78bfa]' : 'text-text-muted'}`}
                          title="Server Custom Emojis"
                        >
                          <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
                        </button>
                      </div>
                      {/* Body: Emojis Grid */}
                      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin text-left">
                        {emojiSearchQuery.trim() ? (
                          <>
                            <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider mb-2 select-none">
                              Search Results
                            </h4>
                            {(() => {
                              const q = emojiSearchQuery.trim().toLowerCase().replace(/^:|:$/g, '');
                              const matchingCustom = customEmojis.filter((ce) => ce.shortcut.toLowerCase().includes(q));
                              const matchingStandard = Array.from(
                                new Set(
                                  emojiCategories.flatMap((cat) =>
                                    cat.emojis.filter(
                                      (emoji) =>
                                        emoji.includes(q) ||
                                        cat.name.toLowerCase().includes(q) ||
                                        (EMOJI_KEYWORDS[emoji] || '').toLowerCase().includes(q)
                                    )
                                  )
                                )
                              ).slice(0, 70);

                              if (matchingCustom.length === 0 && matchingStandard.length === 0) {
                                return (
                                  <div className="text-xs text-text-muted py-6 text-center">
                                    No matching emojis for "{emojiSearchQuery.trim()}"
                                  </div>
                                );
                              }
                              return (
                                <>
                                  {matchingCustom.length > 0 && (
                                    <div className="grid grid-cols-7 gap-1 mb-3">
                                      {matchingCustom.map((ce) => {
                                        const fileId = ce.imageUrl?.split('/').pop() || '';
                                        return (
                                          <button
                                            key={ce.id}
                                            type="button"
                                            onClick={() => setInputText((prev) => `${prev}:${ce.shortcut}: `)}
                                            className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-lg transition-all cursor-pointer"
                                            title={`:${ce.shortcut}:`}
                                          >
                                            <img src={fileId ? fileService.getFileUrl(fileId) : ce.imageUrl} alt={ce.shortcut} className="w-6 h-6 object-contain" />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                  <div className="grid grid-cols-7 gap-1">
                                    {matchingStandard.map((emoji, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setInputText((prev) => prev + emoji)}
                                        className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
                                        title={EMOJI_KEYWORDS[emoji] || emoji}
                                        style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </>
                              );
                            })()}
                          </>
                        ) : selectedEmojiCategory === emojiCategories.length ? (
                          <>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider select-none">
                                Server Custom Emojis ({customEmojis.length})
                              </h4>
                              <button
                                type="button"
                                onClick={() => { setShowEmojiPicker(false); setShowCustomEmojiModal(true); }}
                                className="text-[11px] text-[#a78bfa] hover:underline cursor-pointer"
                              >
                                + Upload
                              </button>
                            </div>
                            {customEmojis.length === 0 ? (
                              <div className="text-xs text-text-muted py-6 text-center">
                                No custom emojis yet. Click <strong>+ Upload</strong> to add one!
                              </div>
                            ) : (
                              <div className="grid grid-cols-7 gap-1">
                                {customEmojis.map((ce) => {
                                  const fileId = ce.imageUrl?.split('/').pop() || '';
                                  return (
                                    <button
                                      key={ce.id}
                                      type="button"
                                      onClick={() => setInputText((prev) => `${prev}:${ce.shortcut}: `)}
                                      className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
                                      title={`:${ce.shortcut}:`}
                                    >
                                      <img src={fileId ? fileService.getFileUrl(fileId) : ce.imageUrl} alt={ce.shortcut} className="w-6 h-6 object-contain" />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <h4 className="text-[11px] font-semibold text-[#a78bfa] uppercase tracking-wider mb-2 select-none">
                              {emojiCategories[selectedEmojiCategory].name}
                            </h4>
                            <div className="grid grid-cols-7 gap-1">
                              {emojiCategories[selectedEmojiCategory].emojis.map((emoji, idx) => (
                                <button 
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setInputText(prev => prev + emoji);
                                  }}
                                  className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg active:scale-90 transition-all cursor-pointer"
                                  style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => {
                    setInputText(prev => prev + '@');
                    setTimeout(() => textareaRef.current?.focus(), 0);
                  }}
                  type="button" 
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors font-bold cursor-pointer"
                >
                  @
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])} 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  type="button" 
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted cursor-pointer"
                  title="Attach file"
                >
                  <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
                </button>
                <button 
                  onClick={() => setIsVanishMode(!isVanishMode)}
                  type="button" 
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${isVanishMode ? 'bg-red-500/20 text-red-400 border border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.3)]' : 'hover:bg-white/5 text-text-muted'}`}
                  title="Toggle Vanish Mode"
                >
                  <i className="fa-solid fa-fire text-[16px]"></i>
                </button>
                <button
                  onClick={() => executeCommand('/tictactoe')}
                  type="button"
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted hover:text-amber-400 cursor-pointer"
                  title="Play Tic-Tac-Toe"
                >
                  <i className="fa-solid fa-gamepad text-[16px]"></i>
                </button>
                <button
                  onClick={() => executeCommand('/skribbl')}
                  type="button"
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted hover:text-sky-400 cursor-pointer"
                  title="Play Skribbl (skribbl.io)"
                >
                  <i className="fa-solid fa-paintbrush text-[16px]"></i>
                </button>
                <button 
                  onClick={() => setIsPollModalOpen(true)}
                  type="button" 
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted cursor-pointer"
                  title="Create Poll"
                >
                  <i className="fa-solid fa-chart-simple text-[16px]"></i>
                </button>
                <button 
                  type="button" 
                  onClick={handleMicClick}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse' : 'hover:bg-white/5 text-text-muted'}`}
                  title={isRecording ? 'Stop Recording' : 'Record Voice Message'}
                >
                  <i className="fa-solid fa-microphone text-lg"></i>
                </button>
                <button type="submit" disabled={(!inputText.trim() && !selectedFile) || uploading} className="bg-brand-600 hover:bg-brand-500 text-white p-2 rounded-xl transition-colors shadow-lg shadow-brand-500/20 disabled:opacity-40">
                  {uploading ? (
                    <i className="fa-solid fa-spinner fa-spin"></i>
                  ) : (
                    <svg fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg"><line x1="22" x2="11" y1="2" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
        
        <Suspense fallback={null}>
          <CreatePollModal 
            roomId={roomId || ''} 
            isOpen={isPollModalOpen} 
            onClose={() => setIsPollModalOpen(false)} 
          />
          <ImageGalleryModal
            images={galleryImages}
            initialIndex={galleryInitialIndex}
            isOpen={galleryOpen}
            onClose={() => setGalleryOpen(false)}
          />
        </Suspense>
        </>
        )}

        {activeView === 'whiteboard' && (
          <div className="w-full p-4 flex-1 min-h-[620px] shrink-0">
            <Suspense fallback={<div className="text-xs text-text-muted p-6">Loading whiteboard...</div>}>
              <Whiteboard roomId={roomId || ''} />
            </Suspense>
          </div>
        )}

        {activeView === 'skribbl' && (
          <div className="w-full p-4 flex-1 min-h-[640px] shrink-0 flex flex-col">
            <Suspense fallback={<div className="text-xs text-text-muted p-6">Loading Skribbl.io...</div>}>
              <SkribblPanel
                roomUrl={skribblUrl}
                onChangeRoomUrl={setSkribblUrl}
                onShareInvite={(url) => {
                  shareSkribblInvite(url, 'shared a Skribbl.io room');
                  addToast('Skribbl invite posted to chat!', 'success');
                }}
                onClose={() => setActiveView('chat')}
              />
            </Suspense>
          </div>
        )}
        </div>
      </main>

      {/* Right Sidebar */}
      {showMembersSidebar && (
        selectedThreadMsg ? (
          <div className="fixed inset-y-0 right-0 z-40 w-80 md:relative md:z-0 shadow-2xl md:shadow-none bg-[#0f111a] border-l border-white/5 flex flex-col transition-transform duration-300">
            <ThreadPanel 
              roomId={roomId || ''} 
              parentMessage={selectedThreadMsg} 
              onClose={() => setSelectedThreadMsg(null)} 
            />
          </div>
        ) : (
          <aside className="fixed inset-y-0 right-0 z-40 w-72 md:relative md:z-0 bg-[#151723] flex flex-col border-l border-white/5 flex-shrink-0 text-left font-sans shadow-2xl md:shadow-none transition-transform duration-300">
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/5 shrink-0">
              <h2 className="font-medium text-white flex items-center gap-1.5">
                Members <span className="text-text-muted text-sm font-normal">({memberList.length})</span>
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(`https://syncstream.dev/invite/room-${roomId}`);
                    addToast("Invite link copied to clipboard!", 'success');
                  }}
                  className="flex items-center gap-1.5 text-xs text-brand-300 bg-brand-900/30 hover:bg-brand-900/50 border border-brand-800/50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Invite
                </button>
                <button 
                  onClick={() => setShowMembersSidebar(false)}
                  className="text-text-muted hover:text-white p-1 transition-colors"
                  title="Close Sidebar"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-4 border-b border-white/5 shrink-0">
              <div className="relative flex items-center">
                <svg className="absolute left-3 text-text-muted" fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" x2="16.65" y1="21" y2="16.65"></line></svg>
                <input
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  className="w-full bg-[#1a1d2d] border border-white/5 text-sm rounded-lg pl-9 pr-4 py-2 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all placeholder-text-muted/60 text-white outline-none"
                  placeholder="Search members..."
                  type="text"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin">
              {onlineMembers.length > 0 && (
                <div>
                  <div 
                    onClick={() => addToast("Online Members: " + onlineMembers.map(m => m.username).join(', '), 'info')}
                    className="flex items-center gap-2 mb-3 text-[13px] font-semibold text-gray-300/90 tracking-wide cursor-pointer hover:text-white transition-colors"
                  >
                    Online — <span className="text-status-online">{onlineMembers.length}</span>
                  </div>
                  <ul className="space-y-3">
                    {onlineMembers.map(m => renderMemberItem(m, 'bg-status-online', false))}
                  </ul>
                  <div 
                    onClick={() => addToast("Online Members: " + onlineMembers.map(m => m.username).join(', '), 'info')}
                    className="mt-3 text-[13px] text-[#a78bfa] hover:underline cursor-pointer"
                  >
                    View all online ({onlineMembers.length})
                  </div>
                </div>
              )}

              {awayMembers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3 text-[13px] font-semibold text-gray-300/90 tracking-wide">
                    Away — <span className="text-status-away">{awayMembers.length}</span>
                  </div>
                  <ul className="space-y-3">
                    {awayMembers.map(m => renderMemberItem(m, 'bg-status-away', false))}
                  </ul>
                </div>
              )}

              {dndMembers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3 text-[13px] font-semibold text-gray-300/90 tracking-wide">
                    Do Not Disturb — <span className="text-red-400">{dndMembers.length}</span>
                  </div>
                  <ul className="space-y-3">
                    {dndMembers.map(m => renderMemberItem(m, 'bg-red-500', false))}
                  </ul>
                </div>
              )}

              {offlineMembers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3 text-[13px] font-semibold text-gray-300/90 tracking-wide">
                    Offline — <span className="text-status-offline">{offlineMembers.length}</span>
                  </div>
                  <ul className="space-y-3">
                    {offlineMembers.map(m => renderMemberItem(m, 'bg-status-offline', true))}
                  </ul>
                  <div 
                    onClick={() => addToast("Offline Members: " + offlineMembers.map(m => m.username).join(', '), 'info')}
                    className="mt-3 text-[13px] text-gray-300/80 hover:text-white hover:underline cursor-pointer"
                  >
                    View all offline ({offlineMembers.length})
                  </div>
                </div>
              )}
            </div>
          </aside>
        )
      )}

      {/* Thread Panel */}
      {activeThreadMsg && (
        <aside className="fixed inset-y-0 right-0 z-40 w-80 md:relative md:z-0 md:flex-shrink-0 bg-[#0f111a] border-l border-white/5 flex flex-col shadow-2xl transition-transform duration-300">
          <ThreadPanel 
            roomId={roomId || ''}
            parentMessage={activeThreadMsg}
            onClose={() => setActiveThreadMsg(null)}
          />
        </aside>
      )}

      </div>

      {/* Footer bar */}
      <footer className="h-10 bg-surface-dim border-t border-white/5 flex items-center justify-between px-4 text-xs text-text-muted z-20 shrink-0 select-none">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-status-online font-semibold">
            🟢 Connected
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-status-offline"></span>
            WebSocket Status: {connectionStatus}
          </div>
          <div>Server: US-East-1</div>
        </div>
        <button onClick={handleLeaveRoom} className="flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors border border-red-500/30 hover:bg-red-500/10 px-3 py-1 rounded-lg">
          Leave Room
          <svg fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" x2="9" y1="12" y2="12"></line></svg>
        </button>
      </footer>

      {showCustomEmojiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCustomEmojiModal(false)} />
          <div className="relative bg-[#151723] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <i className="fa-solid fa-face-grin-stars text-[#a78bfa]"></i>
                Upload Custom Emoji
              </h3>
              <button type="button" onClick={() => setShowCustomEmojiModal(false)} className="text-text-muted hover:text-white cursor-pointer">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateCustomEmoji} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#a78bfa] uppercase mb-1.5">Shortcut Name</label>
                <input
                  type="text"
                  value={customEmojiShortcut}
                  onChange={(e) => setCustomEmojiShortcut(e.target.value)}
                  placeholder="e.g. party_parrot"
                  required
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-text-muted outline-none focus:border-[#8b5cf6]"
                />
                <p className="text-[11px] text-text-muted mt-1">Use in chat as <code>:{customEmojiShortcut || 'shortcut'}:</code></p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#a78bfa] uppercase mb-1.5">Emoji Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCustomEmojiFile(e.target.files?.[0] || null)}
                  required
                  className="w-full text-xs text-gray-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#8b5cf6]/20 file:text-[#a78bfa] hover:file:bg-[#8b5cf6]/30 cursor-pointer"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCustomEmojiModal(false)} className="px-4 py-2 text-xs text-text-muted hover:text-white cursor-pointer">Cancel</button>
                <button
                  type="submit"
                  disabled={uploadingCustomEmoji || !customEmojiShortcut.trim() || !customEmojiFile}
                  className="px-5 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {uploadingCustomEmoji ? 'Uploading...' : 'Upload Emoji'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRoomDetails && (
        <Suspense fallback={null}>
          <RoomDetailsModal
            isOpen={showRoomDetails}
            onClose={() => setShowRoomDetails(false)}
            room={room || { id: 'unknown', name: 'Unknown Room' }}
            memberCount={memberList.length}
          />
        </Suspense>
      )}

      {/* Modals & Overlays */}
      {selectedProfileUsername && (
        <UserProfilePopover 
          username={selectedProfileUsername} 
          position={profilePopoverPos} 
          onClose={() => setSelectedProfileUsername(null)} 
        />
      )}
    </div>
  );
};

const EMOJI_KEYWORDS: Record<string, string> = {
  '😀': 'grinning smile happy',
  '😃': 'smile happy joy',
  '😄': 'smile laugh happy',
  '😁': 'grin happy teeth',
  '😆': 'laugh lol happy',
  '😅': 'sweat smile nervous laugh',
  '😂': 'joy laugh tears lol funny',
  '🤣': 'rofl laugh funny floor',
  '😊': 'blush smile cute happy',
  '😇': 'angel halo innocent',
  '🙂': 'slight smile calm',
  '😉': 'wink flirt',
  '😍': 'heart eyes love crush',
  '🥰': 'love hearts adore warm',
  '😘': 'kiss love heart',
  '😎': 'cool sunglasses chill',
  '🤓': 'nerd glasses geek',
  '🤩': 'star struck amazed excited',
  '🥳': 'party celebrate birthday hat',
  '🥺': 'pleading puppy eyes',
  '😢': 'cry sad tear',
  '😭': 'sob cry sad',
  '😡': 'angry mad rage',
  '🤯': 'mind blown explode',
  '😱': 'scream shock scared',
  '🤗': 'hug warm',
  '🤔': 'think hmm wonder',
  '😴': 'sleep tired zzz',
  '😈': 'devil purple evil',
  '👻': 'ghost halloween spooky',
  '💀': 'skull dead rip',
  '👽': 'alien ufo',
  '🤖': 'robot bot ai syncbot',
  '👋': 'wave hello hi bye',
  '👌': 'ok okay perfect',
  '✌️': 'peace victory v',
  '🤞': 'fingers crossed luck',
  '👍': 'thumbs up yes approve like',
  '👎': 'thumbs down no dislike',
  '👏': 'clap applause congrats',
  '🙌': 'raise hands celebrate praise',
  '🤝': 'handshake deal agree',
  '🙏': 'pray thanks please hope',
  '💪': 'muscle strong flex',
  '👀': 'eyes look watch',
  '🐶': 'dog puppy pet',
  '🐱': 'cat kitty pet',
  '🐼': 'panda bear',
  '🦁': 'lion king',
  '🐸': 'frog pepe',
  '🦄': 'unicorn magic',
  '🚀': 'rocket launch space ship fast',
  '🍕': 'pizza food slice',
  '🍔': 'burger food',
  '☕': 'coffee cafe tea mug',
  '🎂': 'cake birthday party',
  '🍻': 'beer cheers party drink',
  '🥂': 'champagne toast cheers party celebrate',
  '⚽': 'soccer football ball sport',
  '🏀': 'basketball ball sport',
  '🏆': 'trophy win winner champion award',
  '🥇': 'gold medal first win',
  '🎯': 'target bullseye goal',
  '🎲': 'dice game roll luck',
  '🎮': 'game controller gaming play',
  '🎨': 'art paint draw palette',
  '🎤': 'mic microphone sing voice',
  '🎧': 'headphones music audio',
  '💡': 'idea light bulb bright',
  '📱': 'phone mobile device',
  '💻': 'laptop computer code',
  '🔍': 'search find zoom',
  '🔒': 'lock secure private',
  '🔑': 'key unlock',
  '🎁': 'gift present birthday party',
  '🎈': 'balloon party celebrate',
  '🪄': 'magic wand',
  '🎊': 'confetti party celebrate',
  '🎉': 'party tada confetti celebrate',
  '❤️': 'red heart love like',
  '🧡': 'orange heart love',
  '💛': 'yellow heart love',
  '💚': 'green heart love',
  '💙': 'blue heart love',
  '💜': 'purple heart love syncstream',
  '🖤': 'black heart',
  '🤍': 'white heart',
  '💔': 'broken heart sad',
  '💖': 'sparkling heart love',
  '✨': 'sparkles stars magic shine',
  '🔥': 'fire hot lit flame',
  '💯': '100 hundred perfect score',
  '✅': 'check done yes ok',
  '🇮🇳': 'india flag',
  '🇺🇸': 'usa america flag',
};

const emojiCategories = [
  {
    name: 'Smileys & Emotion',
    icon: '😀',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🫣', '🤭', '🫢', '🤫', '🤥', '😶', '😶‍🌫️', '😐', '😑', '😬', '🫠', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '😵‍💫', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾']
  },
  {
    name: 'People & Body',
    icon: '👋',
    emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅', '👄', '💋', '🩸']
  },
  {
    name: 'Animals & Nature',
    icon: '🐱',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦤', '🪶', '🦩', '🦚', '🦜', '🐊', '🐢', '🦎', '🐍', '🐲', '🐉', '🦕', '🦖', '🐳', '🐋', '🐬', '🦭', '🐟', '🐠', '🐡', '🦈', '🐙', '🐚', '🪸', '🐌', '🦋', '🐛', '🐜', '🐝', '🪲', '🐞', '🦗', '🕷️', '🕸️', '🦂', '🦟', '🪰', '🪱', '🦠', '💐', '🌸', '💮', '🏵️', '🌹', '🥀', '🌺', '🌻', '🌼', '🌷', '🌱', '🪴', '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '🍀', '🍁', '🍂', '🍃']
  },
  {
    name: 'Food & Drink',
    icon: '🍔',
    emojis: ['🍇', '🍈', '🍉', '🍊', '🍋', '🍌', '🍍', '🥭', '🍎', '🍏', '🍐', '🍑', '🍒', '🍓', '🫐', '🥝', '🍅', '🫒', '🥥', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🫘', '🌰', '🍞', '🥐', '🥖', '🫓', '🥨', '🥯', '🥞', '🧇', '🧀', '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🫔', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🫕', '🥣', '🥗', '🍿', '🧈', '🧄', '🧂', '🥫', '🍱', '🍘', '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🍥', '🦪', '🍡', '🥟', '🥠', '🥡', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯', '🍼', '🥛', '☕', '🫖', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤', '🧋', '🧃', '🧉', '🧊']
  },
  {
    name: 'Travel & Places',
    icon: '🚗',
    emojis: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛵', '🏍️', '🛺', '🚲', '🛴', '🛹', '🛼', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚂', '🚆', '🚇', '🚊', '🚉', '🚁', '🛩️', '✈️', '🛫', '🛬', '🚀', '🛸', '🛰️', '⛵', '🛥️', '🚤', '🚢', '⚓', '🛟', '🚧', '⛽', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏬', '🏭', '🏰', '🏯', '🏟️', '🗽', '🗼', '⛲', '⛺', '🌁', '🌃', '🌄', '🌅', '🌆', '🌇', '🌉', '🎠', '🎡', '🎢']
  },
  {
    name: 'Activities & Events',
    icon: '⚽',
    emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '🥌', '🎿', '⛷️', '🏂', '🏋️', '🤺', '🤼', '🤸', '⛹️', '🤾', '🧗', '🧘', '🚴', '🚵', '🏊', '🤽', '🚣', '🏄', '🏇', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎫', '🎟️', '🎪', '🎭', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🪕', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🎰', '🧩']
  },
  {
    name: 'Objects & Devices',
    icon: '💡',
    emojis: ['⌚', '📱', '💻', '⌨️', '🖱️', '🖨️', '📺', '📷', '📹', '📼', '🔍', '🔎', '💡', '🔦', '🏮', '🪔', '📔', '📕', '📖', '📗', '📘', '📙', '📚', '📓', '📒', '📃', '📜', '📄', '📰', '📊', '📋', '📌', '📍', '📎', '📏', '📐', '✂️', '🗃️', '🗑️', '🔒', '🔓', '🔏', '🔐', '🔑', '🗝️', '🔨', '🪓', '⛏️', '🛠️', '🛡️', '🪚', '🔧', '🔩', '⚙️', '⚖️', '🔗', '⛓️', '🪝', '🧰', '🧲', '🪜', '🔬', '🔭', '📡', '💉', '💊', '🩹', '🪒', '🧴', '🧻', '🧼', '🧽', '🪠', '🧹', '🧺', '🚪', '🪞', '🪟', '🪑', '🛋️', '🛏️', '🧸', '🖼️', '🛍️', '🎁', '🎈', '🎏', '🎀', '🪄', '🪅', '🎊', '🎉']
  },
  {
    name: 'Symbols & Flags',
    icon: '🔣',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '📴', '📳', '🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏳️‍⚧️', '🇺🇸', '🇬🇧', '🇨🇦', '🇪🇺', '🇯🇵', '🇩🇪', '🇫🇷', '🇮🇹', '🇮🇳', '🇨🇳']
  }
];

export default RoomChatPage;

