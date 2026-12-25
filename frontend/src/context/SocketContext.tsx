import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Client } from '@stomp/stompjs';
import type { IMessage } from '@stomp/stompjs';
import { useAuth } from './AuthContext';
import api from '../services/api';
import { playNotificationSound } from '../utils/audio/notificationSound';

export type ConnectionStatus = 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED';

export interface ChatMessage {
  id?: string;
  roomId: string;
  senderId: string;
  senderName: string;
  content: string;
  messageType: 'TEXT' | 'JOIN' | 'LEAVE' | 'SYSTEM' | 'FILE' | 'IMAGE' | 'AUDIO' | 'POLL' | 'GAME_TICTACTOE';
  createdAt: string;
  sequenceNumber: number;
  parentId?: string;
  reactions?: Record<string, string[]>; // emoji -> array of usernames
  // Local state helper for message reliability
  status?: 'SENDING' | 'SENT' | 'FAILED';
  clientMessageId?: string;
  attachmentId?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  pinned?: boolean;
  editedAt?: string;
  deleted?: boolean;
  isVanishMode?: boolean;
  linkPreviews?: any[];
  pollData?: {
    question: string;
    options: string[];
    votes: Record<string, string[]>; // mapping index as string to array of usernames/userIds
    multipleChoice: boolean;
  };
  gameData?: {
    gameType: string;
    board: (string | null)[];
    player1Id?: string;
    player1Name?: string;
    player2Id?: string;
    player2Name?: string;
    currentTurnId?: string;
    winnerId?: string;
    isGameOver?: boolean;
  };
}

export interface WebRtcSignal {
  type: 'offer' | 'answer' | 'candidate' | 'join' | 'leave';
  roomId: string;
  senderId: string;
  senderUsername: string;
  targetId: string | null;
  sdp?: any;
  candidate?: any;
}

export interface WhiteboardAction {
  type: string;
  prevX: number;
  prevY: number;
  currentX: number;
  currentY: number;
  color: string;
  size: number;
  userId: string;
}

export interface UserPresence {
  userId: string;
  username: string;
  serverId: string | null;
  status: 'ONLINE' | 'AWAY' | 'OFFLINE' | 'DO_NOT_DISTURB';
  customStatusText?: string;
  statusEmoji?: string;
  badges?: string[];
  lastSeen: string;
  
  // Spotify Rich Presence
  isListening?: boolean;
  spotifyTrackId?: string;
  spotifyTrackName?: string;
  spotifyArtist?: string;
  spotifyAlbumArt?: string;
}

interface SocketContextType {
  connectionStatus: ConnectionStatus;
  messages: Record<string, ChatMessage[]>;
  typingUsers: Record<string, Record<string, boolean>>; // roomId -> { username: isTyping }
  presenceUsers: Record<string, UserPresence>; // userId -> presence
  unreadRoomCounts: Record<string, number>;
  joinRoom: (roomId: string) => void;
  leaveRoom: (roomId: string) => void;
  sendMessage: (roomId: string, content: string, clientMessageId: string, parentId?: string, attachmentData?: any, isVanishMode?: boolean, gameData?: any) => void;
  sendReaction: (roomId: string, messageId: string, emoji: string, active: boolean) => void;
  sendTyping: (roomId: string, isTyping: boolean) => void;
  sendGameMove: (roomId: string, messageId: string, cellIndex: number, vsBot?: boolean) => void;
  loadMessages: (roomId: string) => Promise<void>;
  updateMessage: (roomId: string, messageId: string, updates: Partial<ChatMessage>) => void;
  hasMoreMessages: Record<string, boolean>;
  loadMoreMessages: (roomId: string) => Promise<void>;
  getStompClient: () => Client | null;
  readReceipts: Record<string, Record<string, { messageId: string; username: string }>>; // roomId -> userId -> { messageId, username }
  sendReadReceipt: (roomId: string, messageId: string) => void;
  sendWebRtcSignal: (signal: WebRtcSignal) => void;
  editMessage: (roomId: string, messageId: string, content: string) => void;
  deleteMessage: (roomId: string, messageId: string) => void;
  sendPollVote: (roomId: string, messageId: string, optionIndex: number) => void;
  subscribeToWhiteboard: (roomId: string, callback: (action: WhiteboardAction) => void) => () => void;
  sendWhiteboardAction: (roomId: string, action: WhiteboardAction) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

const WS_URL = import.meta.env.VITE_WS_URL || (import.meta.env.PROD ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws` : 'ws://localhost:8080/ws');

export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('DISCONNECTED');
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});
  const [typingUsers, setTypingUsers] = useState<Record<string, Record<string, boolean>>>({});
  const [presenceUsers, setPresenceUsers] = useState<Record<string, UserPresence>>({});
  const [unreadRoomCounts, setUnreadRoomCounts] = useState<Record<string, number>>({});
  
  // Track pagination metadata
  const [messagePages, setMessagePages] = useState<Record<string, number>>({});
  const [hasMoreMessages, setHasMoreMessages] = useState<Record<string, boolean>>({});
  const [readReceipts, setReadReceipts] = useState<Record<string, Record<string, { messageId: string; username: string }>>>({});

  const clientRef = useRef<Client | null>(null);
  const activeRoomsRef = useRef<Set<string>>(new Set());
  const subscriptionsRef = useRef<Record<string, any>>({}); // topic -> subscription object
  const messagesRef = useRef<Record<string, ChatMessage[]>>({}); // keep mutable ref of messages to avoid closures
  const userRef = useRef(user);
  const connectionStatusRef = useRef<ConnectionStatus>(connectionStatus);
  const messagePagesRef = useRef<Record<string, number>>(messagePages);
  const hasMoreMessagesRef = useRef<Record<string, boolean>>(hasMoreMessages);
  const loadedRoomsRef = useRef<Set<string>>(new Set());
  const loadingRoomsRef = useRef<Set<string>>(new Set());

  // Keep refs up to date
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    connectionStatusRef.current = connectionStatus;
  }, [connectionStatus]);

  useEffect(() => {
    messagePagesRef.current = messagePages;
  }, [messagePages]);

  useEffect(() => {
    hasMoreMessagesRef.current = hasMoreMessages;
  }, [hasMoreMessages]);

  const connectSocket = () => {
    if (clientRef.current && clientRef.current.active) return;

    setConnectionStatus('CONNECTING');

    const client = new Client({
      brokerURL: WS_URL,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (str) => {
        console.log('[STOMP DEBUG]', str);
      },
    });

    client.onConnect = () => {
      console.log('STOMP Connected successfully!');
      setConnectionStatus('CONNECTED');

      // Subscribe to global presence channel
      const presenceSub = client.subscribe('/topic/presence', (message: IMessage) => {
        try {
          const presence: UserPresence = JSON.parse(message.body);
          setPresenceUsers((prev) => ({
            ...prev,
            [presence.userId]: presence,
          }));
        } catch (e) {
          console.error('Error parsing presence update', e);
        }
      });
      subscriptionsRef.current['/topic/presence'] = presenceSub;

      // Re-subscribe to existing rooms and sync missed messages
      const activeRooms = Array.from(activeRoomsRef.current);
      activeRooms.forEach(async (roomId) => {
        subscribeToRoom(client, roomId as string);
        await syncMissedMessages(roomId as string);
        fetchRoomPresence(roomId as string);
        fetchReadReceipts(roomId as string);
      });
      
      // Fetch initial unread counts and own presence
      api.get('/api/rooms/unread').then(res => {
        setUnreadRoomCounts(res.data);
      }).catch(err => console.error('Failed to fetch unread counts', err));
      api.get('/api/auth/presence').then(res => {
        if (res.data?.userId) {
          setPresenceUsers((prev) => ({
            ...prev,
            [res.data.userId]: res.data,
          }));
        }
      }).catch(err => console.error('Failed to fetch own presence', err));
    };

    client.onDisconnect = () => {
      console.log('STOMP Disconnected!');
      setConnectionStatus('DISCONNECTED');
    };

    client.onStompError = (frame) => {
      console.error('STOMP broker error:', frame.headers['message']);
      console.error('Additional details:', frame.body);
      setConnectionStatus('DISCONNECTED');
    };

    client.onWebSocketClose = () => {
      console.log('WebSocket closed.');
      setConnectionStatus('DISCONNECTED');
    };

    clientRef.current = client;
    client.activate();
  };

  const disconnectSocket = useCallback(() => {
    if (clientRef.current) {
      // Unsubscribe all
      Object.keys(subscriptionsRef.current).forEach((topic) => {
        subscriptionsRef.current[topic].unsubscribe();
      });
      subscriptionsRef.current = {};
      
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    loadedRoomsRef.current.clear();
    loadingRoomsRef.current.clear();
    setConnectionStatus('DISCONNECTED');
  }, []);

  // Connect / Disconnect WebSocket based on Auth state
  useEffect(() => {
    if (user && token) {
      connectSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, token]);

  useEffect(() => {
    if (connectionStatus !== 'CONNECTED') return;

    const interval = setInterval(() => {
      if (clientRef.current && clientRef.current.connected) {
        clientRef.current.publish({
          destination: '/app/presence/heartbeat',
          body: '{}',
        });
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [connectionStatus]);

  const subscribeToRoom = useCallback((client: Client, roomId: string) => {
    const chatTopic = `/topic/rooms/${roomId}`;
    const typingTopic = `/topic/rooms/${roomId}/typing`;
    const readsTopic = `/topic/rooms/${roomId}/reads`;

    // Subscribe to chat messages
    if (!subscriptionsRef.current[chatTopic]) {
      const chatSub = client.subscribe(chatTopic, (message: IMessage) => {
        try {
          const chatMsg: ChatMessage = JSON.parse(message.body);
          
          setMessages((prev) => {
            const currentRoomMsgs = prev[roomId] || [];
            
            // Avoid duplicate rendering by checking sequence number or clientMessageId
            const duplicate = currentRoomMsgs.some(
              (m) => m.sequenceNumber === chatMsg.sequenceNumber || 
                     (chatMsg.clientMessageId && m.clientMessageId === chatMsg.clientMessageId)
            );
            
            if (duplicate) {
              // Update status from SENDING to SENT for matching local messages or update reactions if it's the same msg
              return {
                ...prev,
                [roomId]: currentRoomMsgs.map((m) => {
                  if (m.sequenceNumber === chatMsg.sequenceNumber || (chatMsg.clientMessageId && m.clientMessageId === chatMsg.clientMessageId)) {
                    return { ...chatMsg, status: 'SENT' as const }; // Always take the latest state from server (includes reactions)
                  }
                  return m;
                }),
              };
            }

            return {
              ...prev,
              [roomId]: [...currentRoomMsgs, { ...chatMsg, status: 'SENT' as const }].sort(
                (a, b) => a.sequenceNumber - b.sequenceNumber
              ),
            };
          });

          // Update unread count if it's not our own message and we're not currently looking at this room
          // (assuming if we are at the bottom of the room, read receipts will naturally clear it)
          if (chatMsg.senderId !== userRef.current?.id) {
            playNotificationSound();
            setUnreadRoomCounts(prev => ({
              ...prev,
              [roomId]: (prev[roomId] || 0) + 1
            }));
          }

        } catch (e) {
          console.error('Error parsing room message', e);
        }
      });
      subscriptionsRef.current[chatTopic] = chatSub;
    }

    // Subscribe to typing notifications
    if (!subscriptionsRef.current[typingTopic]) {
      const typingSub = client.subscribe(typingTopic, (message: IMessage) => {
        try {
          const event = JSON.parse(message.body);
          const { username, isTyping } = event;
          
          setTypingUsers((prev) => {
            const roomTyping = prev[roomId] || {};
            return {
              ...prev,
              [roomId]: {
                ...roomTyping,
                [username]: isTyping,
              },
            };
          });
        } catch (e) {
          console.error('Error parsing typing event', e);
        }
      });
      subscriptionsRef.current[typingTopic] = typingSub;
    }

    // Subscribe to read receipts
    if (!subscriptionsRef.current[readsTopic]) {
      const readsSub = client.subscribe(readsTopic, (message: IMessage) => {
        try {
          const receipt = JSON.parse(message.body);
          setReadReceipts((prev) => {
            const roomReads = prev[roomId] || {};
            return {
              ...prev,
              [roomId]: {
                ...roomReads,
                [receipt.userId]: { messageId: receipt.messageId, username: receipt.username },
              },
            };
          });
        } catch (e) {
          console.error('Error parsing read receipt event', e);
        }
      });
      subscriptionsRef.current[readsTopic] = readsSub;
    }
  }, []);

  const syncMissedMessages = useCallback(async (roomId: string) => {
    const currentRoomMsgs = messagesRef.current[roomId] || [];
    if (currentRoomMsgs.length === 0) return;

    // Get max sequence number currently stored locally
    const maxSeq = currentRoomMsgs.reduce(
      (max, m) => (m.sequenceNumber > max ? m.sequenceNumber : max),
      0
    );

    try {
      const response = await api.get(`/api/rooms/${roomId}/messages/after`, {
        params: { seq: maxSeq },
      });
      
      const missedMsgs: ChatMessage[] = response.data;
      if (missedMsgs.length > 0) {
        console.log(`Syncing ${missedMsgs.length} missed messages for room: ${roomId}`);
        setMessages((prev) => {
          const existing = prev[roomId] || [];
          const merged = [...existing];
          
          missedMsgs.forEach((msg) => {
            const index = merged.findIndex(
              (m) => m.sequenceNumber === msg.sequenceNumber ||
                     (msg.clientMessageId && m.clientMessageId === msg.clientMessageId)
            );
            if (index !== -1) {
              merged[index] = { ...msg, status: 'SENT' };
            } else {
              merged.push({ ...msg, status: 'SENT' });
            }
          });

          return {
            ...prev,
            [roomId]: merged.sort((a, b) => a.sequenceNumber - b.sequenceNumber),
          };
        });
      }
    } catch (e) {
      console.error('Failed to sync missed messages', e);
    }
  }, []);

  const fetchRoomPresence = useCallback(async (roomId: string) => {
    try {
      const response = await api.get(`/api/rooms/${roomId}/presence`);
      const presenceData = response.data;
      setPresenceUsers((prev) => ({
        ...prev,
        ...presenceData,
      }));
    } catch (e) {
      console.error('Failed to fetch room presence', e);
    }
  }, []);

  const fetchReadReceipts = useCallback(async (roomId: string) => {
    try {
      const response = await api.get(`/api/rooms/${roomId}/reads`);
      const receipts = response.data; // List<ReadReceiptDto>
      setReadReceipts((prev) => {
        const roomReads = { ...(prev[roomId] || {}) };
        receipts.forEach((r: any) => {
          roomReads[r.userId] = { messageId: r.messageId, username: r.username };
        });
        return {
          ...prev,
          [roomId]: roomReads,
        };
      });
    } catch (e) {
      console.error('Failed to fetch read receipts', e);
    }
  }, []);

  const joinRoom = useCallback((roomId: string) => {
    activeRoomsRef.current.add(roomId);
    if (clientRef.current && clientRef.current.connected) {
      subscribeToRoom(clientRef.current, roomId);
      fetchRoomPresence(roomId);
      fetchReadReceipts(roomId);
    }
  }, [subscribeToRoom, fetchRoomPresence, fetchReadReceipts]);

  const leaveRoom = useCallback((roomId: string) => {
    activeRoomsRef.current.delete(roomId);
    
    // Unsubscribe from STOMP topics
    const chatTopic = `/topic/rooms/${roomId}`;
    const typingTopic = `/topic/rooms/${roomId}/typing`;
    const readsTopic = `/topic/rooms/${roomId}/reads`;

    [chatTopic, typingTopic, readsTopic].forEach((topic) => {
      if (subscriptionsRef.current[topic]) {
        try {
          subscriptionsRef.current[topic].unsubscribe();
        } catch {
          // Ignore unsubscribe errors if STOMP is already disconnected
        }
        delete subscriptionsRef.current[topic];
      }
    });
  }, []);

  const sendMessage = useCallback((roomId: string, content: string, clientMessageId: string, parentId?: string, attachmentData?: any, isVanishMode?: boolean, gameData?: any) => {
    const currentUser = userRef.current;
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') {
      // Append as failed message locally
      const failedMsg: ChatMessage = {
        roomId,
        senderId: currentUser?.id || 'me',
        senderName: currentUser?.username || 'me',
        content,
        messageType: 'TEXT',
        createdAt: new Date().toISOString(),
        sequenceNumber: -1,
        parentId,
        status: 'FAILED',
        clientMessageId,
        isVanishMode,
        ...(attachmentData && {
          messageType: attachmentData.messageType || 'FILE',
          ...(attachmentData.attachmentId && { attachmentId: attachmentData.attachmentId }),
          ...(attachmentData.fileName && { fileName: attachmentData.fileName }),
          ...(attachmentData.fileSize !== undefined && { fileSize: attachmentData.fileSize }),
          ...(attachmentData.fileType && { fileType: attachmentData.fileType }),
          ...(attachmentData.pollData && { pollData: attachmentData.pollData }),
        }),
        ...(gameData && {
          messageType: 'GAME_TICTACTOE',
          gameData,
        }),
      };

      setMessages((prev) => ({
        ...prev,
        [roomId]: [...(prev[roomId] || []), failedMsg],
      }));
      return;
    }

    // Append as sending message locally
    const sendingMsg: ChatMessage = {
      roomId,
      senderId: currentUser?.id || 'me',
      senderName: currentUser?.username || 'me',
      content,
      messageType: 'TEXT',
      createdAt: new Date().toISOString(),
      sequenceNumber: -1,
      parentId,
      status: 'SENDING',
      clientMessageId,
      isVanishMode,
      ...(attachmentData && {
        messageType: attachmentData.messageType || 'FILE',
        ...(attachmentData.attachmentId && { attachmentId: attachmentData.attachmentId }),
        ...(attachmentData.fileName && { fileName: attachmentData.fileName }),
        ...(attachmentData.fileSize !== undefined && { fileSize: attachmentData.fileSize }),
        ...(attachmentData.fileType && { fileType: attachmentData.fileType }),
        ...(attachmentData.pollData && { pollData: attachmentData.pollData }),
      }),
      ...(gameData && {
        messageType: 'GAME_TICTACTOE',
        gameData,
      }),
    };

    setMessages((prev) => ({
      ...prev,
      [roomId]: [...(prev[roomId] || []), sendingMsg],
    }));

    clientRef.current.publish({
      destination: `/app/rooms/${roomId}/message`,
      body: JSON.stringify({ 
        content, 
        clientMessageId, 
        parentId,
        isVanishMode,
        ...(attachmentData && {
          messageType: attachmentData.messageType || 'FILE',
          ...(attachmentData.attachmentId && { attachmentId: attachmentData.attachmentId }),
          ...(attachmentData.fileName && { fileName: attachmentData.fileName }),
          ...(attachmentData.fileSize !== undefined && { fileSize: attachmentData.fileSize }),
          ...(attachmentData.fileType && { fileType: attachmentData.fileType }),
          ...(attachmentData.pollData && { pollData: attachmentData.pollData }),
        }),
        ...(gameData && {
          messageType: 'GAME_TICTACTOE',
          gameData,
        }),
      }),
    });
  }, []);

  const sendReaction = useCallback((roomId: string, messageId: string, emoji: string, active: boolean) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return;

    clientRef.current.publish({
      destination: `/app/rooms/${roomId}/reactions`,
      body: JSON.stringify({ messageId, emoji, active }),
    });
  }, []);

  const sendPollVote = useCallback((roomId: string, messageId: string, optionIndex: number) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return;

    clientRef.current.publish({
      destination: `/app/rooms/${roomId}/polls/vote`,
      body: JSON.stringify({ messageId, optionIndex }),
    });
  }, []);

  const editMessage = useCallback((roomId: string, messageId: string, content: string) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return;

    clientRef.current.publish({
      destination: `/app/rooms/${roomId}/message/edit`,
      body: JSON.stringify({ messageId, content }),
    });
  }, []);

  const deleteMessage = useCallback((roomId: string, messageId: string) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return;

    clientRef.current.publish({
      destination: `/app/rooms/${roomId}/message/delete`,
      body: JSON.stringify({ messageId }),
    });
  }, []);

  const sendTyping = useCallback((roomId: string, isTyping: boolean) => {
    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/rooms/${roomId}/typing`,
        body: JSON.stringify({ isTyping }),
      });
    }
  }, []);

  const sendGameMove = useCallback((roomId: string, messageId: string, cellIndex: number, vsBot: boolean = false) => {
    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/rooms/${roomId}/game/move`,
        body: JSON.stringify({ messageId, cellIndex, vsBot }),
      });
    }
  }, []);

  const subscribeToWhiteboard = useCallback((roomId: string, callback: (action: WhiteboardAction) => void) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return () => {};

    const subscription = clientRef.current.subscribe(
      `/topic/room.${roomId}.whiteboard`,
      (message) => {
        const action: WhiteboardAction = JSON.parse(message.body);
        callback(action);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const sendWhiteboardAction = useCallback((roomId: string, action: WhiteboardAction) => {
    if (!clientRef.current || connectionStatusRef.current !== 'CONNECTED') return;

    clientRef.current.publish({
      destination: `/app/room/${roomId}/whiteboard`,
      body: JSON.stringify(action),
    });
  }, []);

  const sendReadReceipt = useCallback((roomId: string, messageId: string) => {
    const currentUser = userRef.current;
    if (clientRef.current && clientRef.current.connected && currentUser) {
      // Local optimistic update
      setReadReceipts((prev) => {
        const roomReads = prev[roomId] || {};
        return {
          ...prev,
          [roomId]: {
            ...roomReads,
            [currentUser.id]: { messageId, username: currentUser.username },
          },
        };
      });

      clientRef.current.publish({
        destination: `/app/rooms/${roomId}/read`,
        body: JSON.stringify({ messageId }),
      });
    }
  }, []);

  const updateMessage = useCallback((roomId: string, messageId: string, updates: Partial<ChatMessage>) => {
    setMessages(prev => {
      const roomMsgs = prev[roomId] || [];
      return {
        ...prev,
        [roomId]: roomMsgs.map(m => m.id === messageId ? { ...m, ...updates } : m)
      };
    });
  }, []);

  const sendWebRtcSignal = useCallback((signal: WebRtcSignal) => {
    if (clientRef.current && clientRef.current.connected) {
      clientRef.current.publish({
        destination: `/app/rooms/${signal.roomId}/webrtc`,
        body: JSON.stringify(signal),
      });
    } else {
      console.warn('Cannot send WebRTC signal, STOMP client disconnected');
    }
  }, []);

  const loadMessages = useCallback(async (roomId: string) => {
    if (loadedRoomsRef.current.has(roomId) || loadingRoomsRef.current.has(roomId)) return;
    loadingRoomsRef.current.add(roomId);

    try {
      const response = await api.get(`/api/rooms/${roomId}/messages`, {
        params: { page: 0, size: 40 },
      });
      const data = response.data;
      
      // Reverse history messages from Mongo so they render chronological (ascending seq)
      const formattedMsgs = [...data.content].reverse().map((m: ChatMessage) => ({
        ...m,
        status: 'SENT' as const,
      }));

      setMessages((prev) => ({
        ...prev,
        [roomId]: formattedMsgs,
      }));

      setMessagePages((prev) => ({ ...prev, [roomId]: 0 }));
      setHasMoreMessages((prev) => ({ ...prev, [roomId]: !data.last }));
      loadedRoomsRef.current.add(roomId);
    } catch (e) {
      console.error('Failed to load room messages', e);
    } finally {
      loadingRoomsRef.current.delete(roomId);
    }
  }, []);

  const loadMoreMessages = useCallback(async (roomId: string) => {
    if (!hasMoreMessagesRef.current[roomId]) return;

    const nextPage = (messagePagesRef.current[roomId] || 0) + 1;

    try {
      const response = await api.get(`/api/rooms/${roomId}/messages`, {
        params: { page: nextPage, size: 40 },
      });
      const data = response.data;
      
      const formattedMsgs = [...data.content].reverse().map((m: ChatMessage) => ({
        ...m,
        status: 'SENT' as const,
      }));

      setMessages((prev) => {
        const existing = prev[roomId] || [];
        // Prepend older messages at the start of the array
        return {
          ...prev,
          [roomId]: [...formattedMsgs, ...existing],
        };
      });

      setMessagePages((prev) => ({ ...prev, [roomId]: nextPage }));
      setHasMoreMessages((prev) => ({ ...prev, [roomId]: !data.last }));
    } catch (e) {
      console.error('Failed to load more messages', e);
    }
  }, []);

  const getStompClient = useCallback(() => clientRef.current, []);

  const contextValue = useMemo(() => ({
    connectionStatus,
    messages,
    typingUsers,
    presenceUsers,
    joinRoom,
    leaveRoom,
    sendMessage,
    sendReaction,
    sendTyping,
    sendGameMove,
    updateMessage,
    loadMessages,
    hasMoreMessages,
    loadMoreMessages,
    getStompClient,
    readReceipts,
    sendReadReceipt,
    sendWebRtcSignal,
    editMessage,
    deleteMessage,
    unreadRoomCounts,
    sendPollVote,
    subscribeToWhiteboard,
    sendWhiteboardAction,
  }), [
    connectionStatus,
    messages,
    typingUsers,
    presenceUsers,
    joinRoom,
    leaveRoom,
    sendMessage,
    sendReaction,
    sendTyping,
    sendGameMove,
    updateMessage,
    loadMessages,
    hasMoreMessages,
    loadMoreMessages,
    getStompClient,
    readReceipts,
    sendReadReceipt,
    sendWebRtcSignal,
    editMessage,
    deleteMessage,
    unreadRoomCounts,
    sendPollVote,
    subscribeToWhiteboard,
    sendWhiteboardAction,
  ]);

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

