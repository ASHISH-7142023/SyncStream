import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';

interface CustomEmojiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (shortcut: string, emojis: any[]) => void;
}

/**
 * Modal for uploading custom server emojis with a shortcut name.
 */
export const CustomEmojiModal: React.FC<CustomEmojiModalProps> = ({ isOpen, onClose, onUploaded }) => {
  const { addToast } = useToast();
  const [shortcutInput, setShortcutInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const shortcut = shortcutInput.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    if (!shortcut || !file) {
      addToast('Provide a shortcut name (letters/numbers/underscore) and an image file.', 'error');
      return;
    }

    setUploading(true);
    try {
      const { emojiService } = await import('../../services/emojiService');
      await emojiService.createEmoji(shortcut, file);
      const emojis = await emojiService.getAllEmojis();
      onUploaded(shortcut, emojis);
      setShortcutInput('');
      setFile(null);
      onClose();
      addToast(`Custom emoji :${shortcut}: uploaded!`, 'success');
    } catch (err: any) {
      addToast(err.response?.data || 'Failed to upload custom emoji', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#151723] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <i className="fa-solid fa-face-grin-stars text-[#a78bfa]"></i>
            Upload Custom Emoji
          </h3>
          <button type="button" onClick={onClose} className="text-text-muted hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#a78bfa] uppercase mb-1.5">Shortcut Name</label>
            <input
              type="text"
              value={shortcutInput}
              onChange={(e) => setShortcutInput(e.target.value)}
              placeholder="e.g. party_parrot"
              required
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-text-muted outline-none focus:border-[#8b5cf6]"
            />
            <p className="text-[11px] text-text-muted mt-1">
              Use in chat as <code>:{shortcutInput || 'shortcut'}:</code>
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#a78bfa] uppercase mb-1.5">Emoji Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
              className="w-full text-xs text-gray-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#8b5cf6]/20 file:text-[#a78bfa] hover:file:bg-[#8b5cf6]/30 cursor-pointer"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-text-muted hover:text-white cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !shortcutInput.trim() || !file}
              className="px-5 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Uploading...' : 'Upload Emoji'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
