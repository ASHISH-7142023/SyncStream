import React, { useEffect, useRef, useState } from 'react';
import { Shuffle, Upload, X } from 'lucide-react';
import {
  AVATAR_ACCENT_COLORS,
  formatPortraitAvatar,
  isImageAvatarUrl,
  parsePortraitAvatar,
  PORTRAIT_PRESETS,
  getDefaultPortraitForUsername,
} from '../../utils/portraitAvatars';
import { PortraitSvg } from '../ui/PortraitSvg';
import { fileService } from '../../services/fileService';
import { useToast } from '../../context/ToastContext';

interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar?: string | null;
  username: string;
  displayName?: string;
  /** Called with the chosen avatar string (`portrait:<id>:<hex>` or uploaded URL) and displayName. */
  onSave: (newAvatar: string, newDisplayName?: string) => Promise<void> | void;
  allowDisplayNameEdit?: boolean;
}

/**
 * Discord-inspired illustrated comic portrait & accent color selector modal.
 */
const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  isOpen,
  onClose,
  currentAvatar,
  username,
  displayName = '',
  onSave,
  allowDisplayNameEdit = true,
}) => {
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(PORTRAIT_PRESETS[0].id);
  const [selectedAccentHex, setSelectedAccentHex] = useState<string>(AVATAR_ACCENT_COLORS[2].hex);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [editedDisplayName, setEditedDisplayName] = useState<string>(displayName || username);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'male' | 'female' | 'other'>('all');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setEditedDisplayName(displayName || username);
    if (isImageAvatarUrl(currentAvatar)) {
      setUploadedUrl(currentAvatar || null);
      const def = getDefaultPortraitForUsername(username);
      setSelectedPresetId(def.preset.id);
      setSelectedAccentHex(def.accentHex);
    } else {
      setUploadedUrl(null);
      const parsed = parsePortraitAvatar(currentAvatar) || getDefaultPortraitForUsername(username);
      setSelectedPresetId(parsed.preset.id);
      setSelectedAccentHex(parsed.accentHex);
    }
  }, [isOpen, currentAvatar, username, displayName]);

  if (!isOpen) return null;

  const activePreset =
    PORTRAIT_PRESETS.find((p) => p.id === selectedPresetId) || PORTRAIT_PRESETS[0];

  const visiblePresets =
    categoryFilter === 'all'
      ? PORTRAIT_PRESETS
      : PORTRAIT_PRESETS.filter((p) => p.category === categoryFilter);

  const handleRandomize = () => {
    const randomPreset = PORTRAIT_PRESETS[Math.floor(Math.random() * PORTRAIT_PRESETS.length)];
    const randomColor =
      AVATAR_ACCENT_COLORS[Math.floor(Math.random() * AVATAR_ACCENT_COLORS.length)];
    setUploadedUrl(null);
    setSelectedPresetId(randomPreset.id);
    setSelectedAccentHex(randomColor.hex);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await fileService.uploadFile(file);
      const url = fileService.getStoredFilePath(res.fileId);
      setUploadedUrl(url);
      addToast('Custom avatar uploaded! Click Save Changes to apply.', 'success');
    } catch {
      addToast('Failed to upload image. Please try another file.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const finalAvatar = uploadedUrl || formatPortraitAvatar(selectedPresetId, selectedAccentHex);
      await onSave(finalAvatar, allowDisplayNameEdit ? editedDisplayName.trim() || username : undefined);
      onClose();
    } catch {
      addToast('Could not save avatar changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#1a1c26] border border-white/10 shadow-2xl overflow-hidden text-left animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Preview Header */}
        <div className="p-5 pb-4 border-b border-white/10 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-full p-0.5 shrink-0 ring-2 ring-offset-2 ring-offset-[#1a1c26]"
            style={{ ['--tw-ring-color' as string]: selectedAccentHex }}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-[#0f1117]">
              {uploadedUrl ? (
                <img
                  src={fileService.resolveAvatarUrl(uploadedUrl)}
                  alt="Custom avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <PortraitSvg preset={activePreset} accentHex={selectedAccentHex} />
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8]">
                Edit Profile Avatar
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close avatar picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {allowDisplayNameEdit ? (
              <input
                type="text"
                value={editedDisplayName}
                onChange={(e) => setEditedDisplayName(e.target.value)}
                maxLength={32}
                placeholder={activePreset.title}
                className="w-full bg-[#10121a] border border-white/10 rounded-lg px-3 py-1.5 text-sm font-semibold text-white focus:outline-none focus:border-[#7C3AED]"
              />
            ) : (
              <div className="text-base font-bold text-white truncate">{activePreset.title}</div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Avatar Section Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                Avatar ({visiblePresets.length})
              </span>
              <div className="flex items-center gap-1 bg-[#10121a] p-0.5 rounded-lg border border-white/5 text-[11px]">
                {(['all', 'male', 'female', 'other'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2 py-0.5 rounded-md capitalize transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[#7C3AED] text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#a78bfa]" /> Shuffle
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadPhoto}
              />
            </div>
          </div>

          {/* 5-Column Scrollable Portrait Grid */}
          <div className="rounded-xl border border-white/10 bg-[#10121a] p-3.5 max-h-[290px] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-5 gap-3">
              {visiblePresets.map((preset) => {
                const isSelected = !uploadedUrl && selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.title}
                    onClick={() => {
                      setUploadedUrl(null);
                      setSelectedPresetId(preset.id);
                    }}
                    className={`relative rounded-full aspect-square p-0.5 transition-all cursor-pointer focus:outline-none ${
                      isSelected
                        ? 'ring-2 ring-white scale-105 shadow-[0_0_16px_rgba(124,58,237,0.45)]'
                        : 'hover:scale-105 opacity-90 hover:opacity-100'
                    }`}
                  >
                    <PortraitSvg preset={preset} accentHex={selectedAccentHex} className="w-full h-full rounded-full" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                Accent Color
              </span>
              <span className="text-xs text-slate-400">
                {AVATAR_ACCENT_COLORS.find((c) => c.hex === selectedAccentHex)?.label || 'Custom'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              {AVATAR_ACCENT_COLORS.map((color) => {
                const isActive = selectedAccentHex.toLowerCase() === color.hex.toLowerCase();
                return (
                  <button
                    key={color.id}
                    type="button"
                    title={color.label}
                    aria-label={color.label}
                    onClick={() => {
                      setUploadedUrl(null);
                      setSelectedAccentHex(color.hex);
                    }}
                    className={`w-9 h-9 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1c26] scale-110'
                        : 'hover:scale-110 opacity-90 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-5 py-4 bg-[#141620] border-t border-white/10 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || uploading}
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] transition-colors shadow-lg shadow-purple-600/20 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvatarPickerModal;
