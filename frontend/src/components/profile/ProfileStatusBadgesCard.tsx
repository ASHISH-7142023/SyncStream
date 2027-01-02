import React from 'react';
import {
  Award,
  Bug,
  Check,
  Code2,
  Crown,
  Headphones,
  Moon,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';

interface BadgeSpec {
  id: string;
  label: string;
  rarity: 'MYTHIC' | 'LEGENDARY' | 'EPIC' | 'RARE';
  description: string;
  gradient: string;
  border: string;
  text: string;
  icon: React.FC<{ className?: string }>;
}

const BADGE_CATALOG: BadgeSpec[] = [
  {
    id: 'Developer',
    label: 'Developer',
    rarity: 'LEGENDARY',
    description: 'Core builder shaping real-time systems',
    gradient: 'from-cyan-500/25 via-blue-500/20 to-indigo-500/25',
    border: 'border-cyan-400/50',
    text: 'text-cyan-200',
    icon: Code2,
  },
  {
    id: 'Early Adopter',
    label: 'Early Adopter',
    rarity: 'MYTHIC',
    description: 'SyncStream 2027 Founding Member',
    gradient: 'from-fuchsia-500/25 via-purple-500/20 to-pink-500/25',
    border: 'border-fuchsia-400/50',
    text: 'text-fuchsia-200',
    icon: Rocket,
  },
  {
    id: 'VIP',
    label: 'VIP',
    rarity: 'MYTHIC',
    description: 'Elevated workspace supporter',
    gradient: 'from-amber-400/25 via-yellow-500/20 to-orange-500/25',
    border: 'border-amber-400/55',
    text: 'text-amber-200',
    icon: Crown,
  },
  {
    id: 'Moderator',
    label: 'Moderator',
    rarity: 'EPIC',
    description: 'Trusted room & community guardian',
    gradient: 'from-emerald-500/25 via-teal-500/20 to-green-500/25',
    border: 'border-emerald-400/50',
    text: 'text-emerald-200',
    icon: ShieldCheck,
  },
  {
    id: 'Bug Hunter',
    label: 'Bug Hunter',
    rarity: 'EPIC',
    description: 'Caught edge cases before ship time',
    gradient: 'from-rose-500/25 via-red-500/20 to-orange-500/25',
    border: 'border-rose-400/50',
    text: 'text-rose-200',
    icon: Bug,
  },
  {
    id: 'Voice Regular',
    label: 'Voice Regular',
    rarity: 'RARE',
    description: 'Active in Drop-In Voice Lounges',
    gradient: 'from-sky-500/25 via-indigo-500/20 to-violet-500/25',
    border: 'border-sky-400/50',
    text: 'text-sky-200',
    icon: Headphones,
  },
  {
    id: 'Skribbl Pro',
    label: 'Skribbl Pro',
    rarity: 'RARE',
    description: 'Fastest sketcher in Draw & Guess',
    gradient: 'from-pink-500/25 via-rose-500/20 to-purple-500/25',
    border: 'border-pink-400/50',
    text: 'text-pink-200',
    icon: Palette,
  },
  {
    id: 'Night Owl',
    label: 'Night Owl',
    rarity: 'RARE',
    description: 'Still shipping after midnight',
    gradient: 'from-indigo-500/25 via-slate-600/25 to-purple-600/25',
    border: 'border-indigo-400/50',
    text: 'text-indigo-200',
    icon: Moon,
  },
];

const QUICK_MOODS = [
  { emoji: '🚀', label: 'Shipping', text: 'Shipping SyncStream updates' },
  { emoji: '🎧', label: 'In Zone', text: 'Locked in with music' },
  { emoji: '☕', label: 'Coffee', text: 'Grabbing a quick coffee' },
  { emoji: '🎮', label: 'Games', text: 'Up for Skribbl or Tic-Tac-Toe' },
  { emoji: '💬', label: 'Open', text: 'Open to chat & collaborate' },
];

export interface ProfileStatusBadgesCardProps {
  statusEmoji: string;
  setStatusEmoji: (emoji: string) => void;
  customStatusText: string;
  setCustomStatusText: (text: string) => void;
  userBadges: string[];
  setUserBadges: (badges: string[]) => void;
  savedStatusEmoji?: string;
  savedStatusText?: string;
  savedBadges: string[];
  isEditingStatus: boolean;
  setIsEditingStatus: (editing: boolean) => void;
  onSaveStatus: () => Promise<void>;
  onQuickUpdateStatus: (emoji: string, text: string) => Promise<void>;
  onToggleBadgeImmediate: (badgeId: string) => Promise<void>;
  roomsCount: number;
  messagesCount: number;
  completionPercentage: number;
}

/**
 * Interactive Live Presence Status & Holographic Badge Vault card for Profile Overview.
 */
export const ProfileStatusBadgesCard: React.FC<ProfileStatusBadgesCardProps> = ({
  statusEmoji,
  setStatusEmoji,
  customStatusText,
  setCustomStatusText,
  userBadges,
  setUserBadges,
  savedStatusEmoji,
  savedStatusText,
  savedBadges,
  isEditingStatus,
  setIsEditingStatus,
  onSaveStatus,
  onQuickUpdateStatus,
  onToggleBadgeImmediate,
  roomsCount,
  messagesCount,
  completionPercentage,
}) => {
  const xpScore =
    120 +
    roomsCount * 45 +
    messagesCount * 12 +
    savedBadges.length * 80 +
    Math.round(completionPercentage * 1.5);
  const level = Math.max(1, Math.floor(xpScore / 200));
  const levelProgress = Math.min(100, Math.round(((xpScore % 200) / 200) * 100));
  const rankTitle =
    level >= 6 ? 'SyncStream Legend' : level >= 4 ? 'Workspace Architect' : level >= 2 ? 'Signal Builder' : 'Rising Spark';

  const equippedSpecs = BADGE_CATALOG.filter((b) => savedBadges.includes(b.id));
  const activeEmoji = savedStatusEmoji || '💭';

  return (
    <section className="relative overflow-hidden glass-panel rounded-2xl p-6 border border-white/10 bg-gradient-to-br from-[#121629]/95 via-[#0e1120]/95 to-[#15122b]/95 shadow-[0_12px_40px_rgba(10,12,26,0.45)]">
      {/* Subtle Top Gradient Strip & Ambient Glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-400 via-violet-500 to-amber-400 opacity-85" />
      <div className="pointer-events-none -left-14 -bottom-14 absolute h-40 w-40 rounded-full bg-indigo-600/15 blur-3xl" />

      {/* Card Header */}
      <div className="relative flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500/20 to-purple-500/25 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shadow-inner">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white leading-tight">Status & Badges</h3>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300/75">
              Live Presence & Vault
            </span>
          </div>
        </div>

        {!isEditingStatus && (
          <button
            type="button"
            onClick={() => setIsEditingStatus(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-xs font-medium text-purple-200 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Customize
          </button>
        )}
      </div>

      {isEditingStatus ? (
        <div className="relative space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Current Status</label>
            <div className="flex gap-2">
              <select
                value={statusEmoji}
                onChange={(e) => setStatusEmoji(e.target.value)}
                className="bg-obsidian-900 border border-white/10 text-white rounded-lg px-2 py-2 text-base focus:outline-none focus:border-purple-500 w-16 text-center cursor-pointer"
              >
                {['💭', '🚀', '⚡', '🎧', '🎮', '☕', '🔥', '🌴', '🌙', '💻'].map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={customStatusText}
                onChange={(e) => setCustomStatusText(e.target.value)}
                placeholder="What's your live vibe?"
                className="flex-1 bg-obsidian-900 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 mb-2 block">
              Equip Vault Badges ({userBadges.length}/{BADGE_CATALOG.length})
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BADGE_CATALOG.map((badge) => {
                const Icon = badge.icon;
                const checked = userBadges.includes(badge.id);
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => {
                      if (checked) setUserBadges(userBadges.filter((b) => b !== badge.id));
                      else setUserBadges([...userBadges, badge.id]);
                    }}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      checked
                        ? `bg-gradient-to-r ${badge.gradient} ${badge.border} ${badge.text}`
                        : 'bg-obsidian-900/70 border-white/8 text-slate-400 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{badge.label}</div>
                        <div className="text-[10px] opacity-75 truncate">{badge.rarity}</div>
                      </div>
                    </div>
                    {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onSaveStatus}
              className="px-4 py-1.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
            >
              Save Status & Badges
            </button>
            <button
              type="button"
              onClick={() => setIsEditingStatus(false)}
              className="px-4 py-1.5 bg-transparent border border-white/15 hover:bg-white/5 text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="relative space-y-5">
          {/* Glowing Status Pod */}
          <div className="relative rounded-2xl p-3.5 bg-gradient-to-r from-obsidian-900/90 via-[#14182d]/85 to-obsidian-900/90 border border-white/10">
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/25 via-indigo-500/20 to-cyan-500/20 border border-purple-400/35 flex items-center justify-center text-2xl shadow-lg">
                  {activeEmoji}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0e1120] shadow-[0_0_8px_#34d399]" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">Live Status</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    Active
                  </span>
                </div>
                <p className="text-xs text-slate-300 truncate mt-0.5">
                  {savedStatusText || 'Ready to jump into rooms & voice lounges'}
                </p>
              </div>
            </div>

            {/* Instant 1-Click Mood Switcher */}
            <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-white/5">
              {QUICK_MOODS.map((mood) => {
                const isActive = savedStatusEmoji === mood.emoji && savedStatusText === mood.text;
                return (
                  <button
                    key={mood.label}
                    type="button"
                    onClick={() => onQuickUpdateStatus(mood.emoji, mood.text)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-purple-500/25 text-purple-100 border-purple-400/55 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border-white/10'
                    }`}
                  >
                    <span>{mood.emoji}</span>
                    <span>{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SyncStream Level & Aura Bar */}
          <div className="rounded-xl bg-obsidian-900/60 border border-white/8 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Level {level}</span>
                <span className="text-slate-500">•</span>
                <span className="text-purple-300">{rankTitle}</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">{xpScore} XP</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${Math.max(12, levelProgress)}%` }}
              />
            </div>
          </div>

          {/* Interactive Holographic Badge Vault */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Badge Vault ({equippedSpecs.length} Equipped)
              </h4>
              <span className="text-[10px] text-purple-300/80">Click any badge to equip</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BADGE_CATALOG.map((badge) => {
                const Icon = badge.icon;
                const isEquipped = savedBadges.includes(badge.id);
                return (
                  <button
                    key={badge.id}
                    type="button"
                    title={badge.description}
                    onClick={() => onToggleBadgeImmediate(badge.id)}
                    className={`group relative overflow-hidden rounded-xl p-2.5 border text-left transition-all cursor-pointer hover:-translate-y-0.5 ${
                      isEquipped
                        ? `bg-gradient-to-br ${badge.gradient} ${badge.border} shadow-md`
                        : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <Icon className={`w-4 h-4 ${isEquipped ? badge.text : 'text-slate-400'}`} />
                      <span
                        className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isEquipped
                            ? 'bg-black/30 text-white'
                            : 'bg-white/5 text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {isEquipped ? 'On' : '+'}
                      </span>
                    </div>
                    <div className={`text-[11px] font-semibold truncate ${isEquipped ? 'text-white' : 'text-slate-300'}`}>
                      {badge.label}
                    </div>
                    <div className={`text-[9px] font-medium truncate ${isEquipped ? badge.text : 'text-slate-500'}`}>
                      {badge.rarity}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProfileStatusBadgesCard;
