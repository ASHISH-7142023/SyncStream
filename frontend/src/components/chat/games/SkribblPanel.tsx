import React, { useState, useEffect } from 'react';
import { DEFAULT_SKRIBBL_URL, normalizeSkribblUrl } from '../../../utils/skribblHelper';

interface SkribblPanelProps {
  roomUrl: string;
  onChangeRoomUrl: (url: string) => void;
  onShareInvite: (url: string) => void;
  onClose: () => void;
}

/**
 * Embedded Skribbl.io Draw & Guess multiplayer game view inside SyncStream rooms.
 */
export const SkribblPanel: React.FC<SkribblPanelProps> = ({
  roomUrl,
  onChangeRoomUrl,
  onShareInvite,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(roomUrl || DEFAULT_SKRIBBL_URL);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setUrlInput(roomUrl || DEFAULT_SKRIBBL_URL);
    setUrlError(null);
  }, [roomUrl]);

  const activeUrl = normalizeSkribblUrl(roomUrl) || DEFAULT_SKRIBBL_URL;

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeSkribblUrl(urlInput);
    if (!normalized) {
      setUrlError('Enter a valid https://skribbl.io/ room link');
      return;
    }
    setUrlError(null);
    onChangeRoomUrl(normalized);
    setReloadNonce((n) => n + 1);
  };

  return (
    <div className="flex flex-col h-full w-full min-h-[600px] bg-[#151723] rounded-xl overflow-hidden border border-white/10 shadow-2xl">
      {/* Top Game Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#1a1d2d] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
            <i className="fa-solid fa-paintbrush text-sm"></i>
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white leading-tight">Skribbl.io</h3>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                Draw &amp; Guess
              </span>
            </div>
            <p className="text-[11px] text-gray-400 leading-tight">
              Create a private room below and share its invite link with your SyncStream room
            </p>
          </div>
        </div>

        <form onSubmit={handleLoadUrl} className="flex items-center gap-2 flex-1 max-w-md min-w-[240px]">
          <div className="relative flex-1">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="Paste private room link (https://skribbl.io/?...)"
              className="w-full bg-[#0f111a] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-sky-400/60"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
            title="Load this Skribbl room"
          >
            Load
          </button>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const normalized = normalizeSkribblUrl(urlInput) || activeUrl;
              onShareInvite(normalized);
            }}
            className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Post Skribbl invite card into room chat"
          >
            <i className="fa-solid fa-share-nodes"></i>
            <span>Invite Room</span>
          </button>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
            title="Reload Skribbl"
          >
            <i className="fa-solid fa-rotate-right text-xs"></i>
          </button>
          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
            title="Open Skribbl.io in a new tab"
          >
            <span>New Tab</span>
            <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-[#8b5cf6]/20 hover:bg-[#8b5cf6]/30 border border-[#8b5cf6]/30 text-[#c4b5fd] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-comments"></i>
            <span>Back to Chat</span>
          </button>
        </div>
      </div>

      {urlError && (
        <div className="px-4 py-1.5 bg-red-500/15 border-b border-red-500/30 text-xs text-red-300 text-left">
          {urlError}
        </div>
      )}

      {/* Embedded Skribbl.io Canvas Frame */}
      <div className="relative flex-1 w-full bg-[#0f111a]">
        <iframe
          key={`${activeUrl}-${reloadNonce}`}
          src={activeUrl}
          title="Skribbl.io Multiplayer Draw and Guess"
          className="w-full h-full min-h-[540px] border-0"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>
    </div>
  );
};
