import React from 'react';
import { Mic, MicOff, Headphones, VolumeX, PhoneOff, Radio, Volume2 } from 'lucide-react';
import { useVoiceLounge } from '../../context/VoiceLoungeContext';

interface VoiceLoungeDockProps {
  variant?: 'sidebar' | 'floating';
}

/**
 * Persistent audio lounge control bar with live connection status, Mute, Deafen,
 * Push-to-Talk (Spacebar / Press-and-Hold), and Disconnect controls.
 */
export const VoiceLoungeDock: React.FC<VoiceLoungeDockProps> = ({ variant = 'sidebar' }) => {
  const {
    lounges,
    activeLoungeId,
    activeLoungeName,
    isMuted,
    isDeafened,
    isSpeaking,
    pttEnabled,
    isPttPressed,
    leaveLounge,
    toggleMute,
    toggleDeafen,
    togglePtt,
    setPttPressed,
  } = useVoiceLounge();

  if (!activeLoungeId) return null;

  const participantCount = (lounges[activeLoungeId] || []).length;

  const containerClass =
    variant === 'floating'
      ? 'fixed bottom-5 left-5 md:left-72 z-50 w-72 bg-[#161926]/95 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-3.5 shadow-2xl shadow-black/60 animate-scale-in'
      : 'mx-3 mb-2 bg-[#121521] border border-emerald-500/25 rounded-xl p-3 shadow-lg';

  return (
    <div className={containerClass} data-testid="voice-lounge-dock">
      {/* Status Header */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${isSpeaking ? 'bg-emerald-400 animate-ping' : 'bg-emerald-500'}`} />
          <div className="min-w-0 text-left">
            <p className="text-[11px] font-bold text-emerald-400 leading-tight uppercase tracking-wider">
              Voice Connected
            </p>
            <p className="text-xs text-gray-200 font-medium truncate flex items-center gap-1">
              <Volume2 size={12} className="text-emerald-400 shrink-0" />
              <span className="truncate">{activeLoungeName || activeLoungeId}</span>
              <span className="text-[10px] text-text-muted shrink-0">({participantCount})</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={leaveLounge}
          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-colors cursor-pointer shrink-0"
          title="Disconnect from Voice Lounge"
        >
          <PhoneOff size={14} />
        </button>
      </div>

      {/* Controls Row */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={toggleMute}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            isMuted
              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
              : 'bg-white/5 hover:bg-white/10 text-gray-200 border border-white/5'
          }`}
          title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
        >
          {isMuted ? <MicOff size={13} /> : <Mic size={13} />}
          <span>{isMuted ? 'Muted' : 'Mic'}</span>
        </button>

        <button
          type="button"
          onClick={toggleDeafen}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            isDeafened
              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
              : 'bg-white/5 hover:bg-white/10 text-gray-200 border border-white/5'
          }`}
          title={isDeafened ? 'Undeafen Audio' : 'Deafen Audio'}
        >
          {isDeafened ? <VolumeX size={13} /> : <Headphones size={13} />}
          <span>{isDeafened ? 'Deaf' : 'Audio'}</span>
        </button>

        <button
          type="button"
          onClick={togglePtt}
          className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            pttEnabled
              ? 'bg-[#8b5cf6] text-white border border-[#a78bfa]/40'
              : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
          }`}
          title="Toggle Push-to-Talk (Spacebar)"
        >
          <Radio size={13} />
          <span>PTT</span>
        </button>
      </div>

      {/* Hold-to-Talk interactive trigger when PTT is enabled */}
      {pttEnabled && (
        <button
          type="button"
          onMouseDown={() => setPttPressed(true)}
          onMouseUp={() => setPttPressed(false)}
          onMouseLeave={() => setPttPressed(false)}
          onTouchStart={(e) => {
            e.preventDefault();
            setPttPressed(true);
          }}
          onTouchEnd={() => setPttPressed(false)}
          className={`mt-2 w-full py-1.5 px-3 rounded-lg text-[11px] font-semibold transition-all cursor-pointer select-none border ${
            isPttPressed
              ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
              : 'bg-black/30 hover:bg-white/5 text-gray-300 border-white/10'
          }`}
        >
          {isPttPressed ? '🎙️ Transmitting...' : 'Hold Space or Hold Here to Talk'}
        </button>
      )}
    </div>
  );
};
