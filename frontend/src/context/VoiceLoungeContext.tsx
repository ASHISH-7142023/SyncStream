import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type { IMessage, StompSubscription } from '@stomp/stompjs';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { useToast } from './ToastContext';
import api from '../services/api';
import { buildIceServers } from '../utils/webrtcConfig';

export interface VoiceParticipant {
  roomId: string;
  userId: string;
  username: string;
  avatar?: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
  pttActive: boolean;
  joinedAt?: string;
}

interface VoiceLoungeContextType {
  lounges: Record<string, VoiceParticipant[]>;
  activeLoungeId: string | null;
  activeLoungeName: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  pttEnabled: boolean;
  isPttPressed: boolean;
  remoteAudioStreams: Record<string, MediaStream>;
  joinLounge: (roomId: string, roomName: string) => Promise<void>;
  leaveLounge: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  togglePtt: () => void;
  setPttPressed: (pressed: boolean) => void;
  refreshLounges: () => Promise<void>;
}

const VoiceLoungeContext = createContext<VoiceLoungeContextType | undefined>(undefined);

const RemoteAudioPlayer: React.FC<{ stream: MediaStream; deafened: boolean }> = ({ stream, deafened }) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.srcObject = stream;
      audioRef.current.muted = deafened;
    }
  }, [stream, deafened]);

  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
};

export const VoiceLoungeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { getStompClient, connectionStatus } = useSocket();
  const { addToast } = useToast();

  const [lounges, setLounges] = useState<Record<string, VoiceParticipant[]>>({});
  const [activeLoungeId, setActiveLoungeId] = useState<string | null>(null);
  const [activeLoungeName, setActiveLoungeName] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pttEnabled, setPttEnabled] = useState(false);
  const [isPttPressed, setIsPttPressed] = useState(false);
  const [remoteAudioStreams, setRemoteAudioStreams] = useState<Record<string, MediaStream>>({});

  const activeLoungeIdRef = useRef<string | null>(null);
  const isMutedRef = useRef(false);
  const isDeafenedRef = useRef(false);
  const pttEnabledRef = useRef(false);
  const isPttPressedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Record<string, RTCPeerConnection>>({});
  const signalSubRef = useRef<StompSubscription | null>(null);
  const rosterSubRef = useRef<StompSubscription | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeLoungeIdRef.current = activeLoungeId;
  }, [activeLoungeId]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isDeafenedRef.current = isDeafened;
  }, [isDeafened]);

  useEffect(() => {
    pttEnabledRef.current = pttEnabled;
  }, [pttEnabled]);

  useEffect(() => {
    isPttPressedRef.current = isPttPressed;
  }, [isPttPressed]);

  const publishRosterAction = useCallback(
    (destination: string, payload: Record<string, any> = {}) => {
      const client = getStompClient();
      if (client && client.connected) {
        client.publish({
          destination,
          body: JSON.stringify(payload),
        });
      }
    },
    [getStompClient]
  );

  const sendSignal = useCallback(
    (roomId: string, type: string, targetId: string | null, extra: Record<string, any> = {}) => {
      const client = getStompClient();
      if (client && client.connected) {
        client.publish({
          destination: `/app/voice-lounges/${roomId}/signal`,
          body: JSON.stringify({ type, targetId, ...extra }),
        });
      }
    },
    [getStompClient]
  );

  const syncTrackEnabled = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const shouldTransmit = !isDeafenedRef.current && (!pttEnabledRef.current ? !isMutedRef.current : isPttPressedRef.current);
    stream.getAudioTracks().forEach((track) => {
      track.enabled = shouldTransmit;
    });
  }, []);

  const stopAudioAnalyser = useCallback(() => {
    if (vadTimerRef.current !== null) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  const startAudioAnalyser = useCallback(
    (roomId: string, stream: MediaStream) => {
      stopAudioAnalyser();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx || stream.getAudioTracks().length === 0) return;

      try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        let silenceTicks = 0;

        vadTimerRef.current = window.setInterval(() => {
          const track = stream.getAudioTracks()[0];
          const canSpeak = Boolean(track && track.enabled && !isMutedRef.current && !isDeafenedRef.current);
          if (!canSpeak) {
            if (isSpeakingRef.current) {
              isSpeakingRef.current = false;
              setIsSpeaking(false);
              publishRosterAction(`/app/voice-lounges/${roomId}/state`, { speaking: false });
            }
            return;
          }

          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;

          if (avg > 14) {
            silenceTicks = 0;
            if (!isSpeakingRef.current) {
              isSpeakingRef.current = true;
              setIsSpeaking(true);
              publishRosterAction(`/app/voice-lounges/${roomId}/state`, { speaking: true });
            }
          } else {
            silenceTicks++;
            if (isSpeakingRef.current && silenceTicks >= 3) {
              isSpeakingRef.current = false;
              setIsSpeaking(false);
              publishRosterAction(`/app/voice-lounges/${roomId}/state`, { speaking: false });
            }
          }
        }, 180);
      } catch {
        // Ignore AudioContext restriction errors in headless environments
      }
    },
    [publishRosterAction, stopAudioAnalyser]
  );

  const createPeerConnection = useCallback(
    (roomId: string, targetId: string) => {
      const pc = new RTCPeerConnection(buildIceServers());

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(roomId, 'candidate', targetId, { candidate: event.candidate });
        }
      };

      pc.ontrack = (event) => {
        if (event.streams[0]) {
          setRemoteAudioStreams((prev) => ({
            ...prev,
            [targetId]: event.streams[0],
          }));
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
          setRemoteAudioStreams((prev) => {
            const next = { ...prev };
            delete next[targetId];
            return next;
          });
          delete peersRef.current[targetId];
        }
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      peersRef.current[targetId] = pc;
      return pc;
    },
    [sendSignal]
  );

  const handleSignal = useCallback(
    async (roomId: string, signal: any) => {
      if (signal.senderId === user?.id) return;
      if (signal.targetId && signal.targetId !== user?.id) return;

      const { type, senderId, sdp, candidate } = signal;
      if (type === 'join') {
        const pc = createPeerConnection(roomId, senderId);
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        sendSignal(roomId, 'offer', senderId, { sdp: pc.localDescription });
      } else if (type === 'offer') {
        const pc = peersRef.current[senderId] || createPeerConnection(roomId, senderId);
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sendSignal(roomId, 'answer', senderId, { sdp: pc.localDescription });
      } else if (type === 'answer') {
        const pc = peersRef.current[senderId];
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        }
      } else if (type === 'candidate') {
        const pc = peersRef.current[senderId];
        if (pc && candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
        }
      } else if (type === 'leave') {
        const pc = peersRef.current[senderId];
        if (pc) {
          pc.close();
          delete peersRef.current[senderId];
          setRemoteAudioStreams((prev) => {
            const next = { ...prev };
            delete next[targetIdFrom(senderId)];
            return next;
          });
        }
      }
    },
    [user?.id, createPeerConnection, sendSignal]
  );

  const leaveLounge = useCallback(() => {
    const currentId = activeLoungeIdRef.current;
    if (!currentId) return;

    sendSignal(currentId, 'leave', null);
    publishRosterAction(`/app/voice-lounges/${currentId}/leave`);

    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};

    stopAudioAnalyser();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (signalSubRef.current) {
      signalSubRef.current.unsubscribe();
      signalSubRef.current = null;
    }

    setRemoteAudioStreams({});
    setActiveLoungeId(null);
    setActiveLoungeName(null);
    activeLoungeIdRef.current = null;
    setIsPttPressed(false);

    if (user?.id) {
      setLounges((prev) => ({
        ...prev,
        [currentId]: (prev[currentId] || []).filter((p) => p.userId !== user.id),
      }));
    }
  }, [publishRosterAction, sendSignal, stopAudioAnalyser, user?.id]);

  const joinLounge = useCallback(
    async (roomId: string, roomName: string) => {
      if (activeLoungeIdRef.current === roomId) return;
      if (activeLoungeIdRef.current) {
        leaveLounge();
      }

      let acquiredStream: MediaStream | null = null;
      let startMuted = pttEnabledRef.current;

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const savedMicId = localStorage.getItem('syncstream_micId');
          const audioConstraint = savedMicId && savedMicId !== 'default' ? { deviceId: { exact: savedMicId } } : true;
          acquiredStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint, video: false });
          localStreamRef.current = acquiredStream;
        } catch {
          startMuted = true;
          addToast(`Microphone unavailable — joined ${roomName} in Listen-Only mode`, 'info');
        }
      } else {
        startMuted = true;
      }

      isMutedRef.current = startMuted || isDeafenedRef.current;
      setIsMuted(isMutedRef.current);
      setIsPttPressed(false);
      isPttPressedRef.current = false;
      syncTrackEnabled();

      setActiveLoungeId(roomId);
      setActiveLoungeName(roomName);
      activeLoungeIdRef.current = roomId;

      if (acquiredStream) {
        startAudioAnalyser(roomId, acquiredStream);
      }

      const client = getStompClient();
      if (client && client.connected) {
        signalSubRef.current = client.subscribe(`/topic/voice-lounges/${roomId}/signal`, (message: IMessage) => {
          handleSignal(roomId, JSON.parse(message.body));
        });

        publishRosterAction(`/app/voice-lounges/${roomId}/join`, {
          muted: isMutedRef.current,
          deafened: isDeafenedRef.current,
          pttActive: pttEnabledRef.current,
        });
        sendSignal(roomId, 'join', null);
      }

      if (user) {
        setLounges((prev) => {
          const existing = (prev[roomId] || []).filter((p) => p.userId !== user.id);
          return {
            ...prev,
            [roomId]: [
              ...existing,
              {
                roomId,
                userId: user.id,
                username: user.username,
                avatar: user.avatar,
                muted: isMutedRef.current,
                deafened: isDeafenedRef.current,
                speaking: false,
                pttActive: pttEnabledRef.current,
                joinedAt: new Date().toISOString(),
              },
            ],
          };
        });
      }

      addToast(`Connected to 🔊 ${roomName}`, 'success');
    },
    [addToast, getStompClient, handleSignal, leaveLounge, publishRosterAction, sendSignal, startAudioAnalyser, syncTrackEnabled, user]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    let nextDeafened = isDeafenedRef.current;
    if (!nextMuted && nextDeafened) {
      nextDeafened = false;
      isDeafenedRef.current = false;
      setIsDeafened(false);
    }

    if (pttEnabledRef.current && !nextMuted) {
      pttEnabledRef.current = false;
      setPttEnabled(false);
    }

    syncTrackEnabled();
    if (activeLoungeIdRef.current) {
      publishRosterAction(`/app/voice-lounges/${activeLoungeIdRef.current}/state`, {
        muted: nextMuted,
        deafened: nextDeafened,
        pttActive: pttEnabledRef.current,
      });
    }
  }, [publishRosterAction, syncTrackEnabled]);

  const toggleDeafen = useCallback(() => {
    const nextDeafened = !isDeafenedRef.current;
    isDeafenedRef.current = nextDeafened;
    setIsDeafened(nextDeafened);

    const nextMuted = nextDeafened ? true : pttEnabledRef.current ? !isPttPressedRef.current : false;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    syncTrackEnabled();

    if (activeLoungeIdRef.current) {
      publishRosterAction(`/app/voice-lounges/${activeLoungeIdRef.current}/state`, {
        muted: nextMuted,
        deafened: nextDeafened,
      });
    }
  }, [publishRosterAction, syncTrackEnabled]);

  const setPttPressed = useCallback(
    (pressed: boolean) => {
      if (!pttEnabledRef.current || !activeLoungeIdRef.current) return;
      if (isPttPressedRef.current === pressed) return;

      isPttPressedRef.current = pressed;
      setIsPttPressed(pressed);

      const effectiveMuted = isDeafenedRef.current || !pressed;
      isMutedRef.current = effectiveMuted;
      setIsMuted(effectiveMuted);
      syncTrackEnabled();

      publishRosterAction(`/app/voice-lounges/${activeLoungeIdRef.current}/state`, {
        muted: effectiveMuted,
        pttActive: true,
      });
    },
    [publishRosterAction, syncTrackEnabled]
  );

  const togglePtt = useCallback(() => {
    const nextPtt = !pttEnabledRef.current;
    pttEnabledRef.current = nextPtt;
    setPttEnabled(nextPtt);
    isPttPressedRef.current = false;
    setIsPttPressed(false);

    const nextMuted = nextPtt || isDeafenedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    syncTrackEnabled();

    if (activeLoungeIdRef.current) {
      publishRosterAction(`/app/voice-lounges/${activeLoungeIdRef.current}/state`, {
        muted: nextMuted,
        pttActive: nextPtt,
      });
    }
    addToast(nextPtt ? 'Push-to-Talk enabled (Hold Spacebar to speak)' : 'Open Mic enabled', 'info');
  }, [addToast, publishRosterAction, syncTrackEnabled]);

  // Global Spacebar Push-to-Talk listener when PTT mode is active
  useEffect(() => {
    if (!activeLoungeId || !pttEnabled) return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !isEditableTarget(e.target)) {
        e.preventDefault();
        setPttPressed(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditableTarget(e.target)) {
        e.preventDefault();
        setPttPressed(false);
      }
    };

    const onBlur = () => setPttPressed(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeLoungeId, pttEnabled, setPttPressed]);

  const refreshLounges = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get('/api/rooms/voice-lounges');
      if (res.data && typeof res.data === 'object') {
        setLounges(res.data);
      }
    } catch {
      // Non-blocking background sync
    }
  }, [user?.id]);

  // Subscribe to global Voice Lounge roster updates when STOMP connects
  useEffect(() => {
    if (!user?.id) return;
    refreshLounges();

    if (connectionStatus !== 'CONNECTED') return;
    const client = getStompClient();
    if (!client || !client.connected) return;

    rosterSubRef.current = client.subscribe('/topic/voice-lounges', (message: IMessage) => {
      try {
        const event = JSON.parse(message.body) as { roomId: string; participants: VoiceParticipant[] };
        if (event.roomId) {
          setLounges((prev) => ({
            ...prev,
            [event.roomId]: event.participants || [],
          }));
        }
      } catch {
        // Ignore malformed event
      }
    });

    return () => {
      rosterSubRef.current?.unsubscribe();
      rosterSubRef.current = null;
    };
  }, [connectionStatus, getStompClient, refreshLounges, user?.id]);

  // Clean up media tracks & peers on provider unmount
  useEffect(() => {
    return () => {
      if (activeLoungeIdRef.current) {
        leaveLounge();
      }
    };
  }, [leaveLounge]);

  return (
    <VoiceLoungeContext.Provider
      value={{
        lounges,
        activeLoungeId,
        activeLoungeName,
        isMuted,
        isDeafened,
        isSpeaking,
        pttEnabled,
        isPttPressed,
        remoteAudioStreams,
        joinLounge,
        leaveLounge,
        toggleMute,
        toggleDeafen,
        togglePtt,
        setPttPressed,
        refreshLounges,
      }}
    >
      {children}
      {Object.entries(remoteAudioStreams).map(([peerId, stream]) => (
        <RemoteAudioPlayer key={peerId} stream={stream} deafened={isDeafened} />
      ))}
    </VoiceLoungeContext.Provider>
  );
};

function targetIdFrom(id: string) {
  return id;
}

export const useVoiceLounge = () => {
  const ctx = useContext(VoiceLoungeContext);
  if (!ctx) {
    throw new Error('useVoiceLounge must be used within a VoiceLoungeProvider');
  }
  return ctx;
};
