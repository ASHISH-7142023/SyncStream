import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Clock,
  ExternalLink,
  Flame,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Target,
  X,
} from 'lucide-react';

export interface ProfileExtras {
  vibe: string;
  quest: string;
  skills: string[];
  githubHandle: string;
  websiteUrl: string;
}

const VIBE_OPTIONS = [
  '⚡ Building Mode',
  '🚀 Shipping Live',
  '🎨 Design Flow',
  '☕ Deep Focus',
  '🎮 Down to Play',
];

const SUGGESTED_SKILLS = [
  'React',
  'TypeScript',
  'Spring Boot',
  'WebRTC',
  'WebSockets',
  'Tailwind CSS',
  'UI/UX',
  'Node.js',
  'MongoDB',
  'Redis',
  'System Design',
  'Open Source',
];

const BIO_TEMPLATES = [
  {
    label: 'Builder',
    text: 'Shipping real-time apps, clean interfaces, and fast collaborative workflows on SyncStream.',
  },
  {
    label: 'Designer',
    text: 'Crafting dark-mode experiences, fluid micro-interactions, and expressive community spaces.',
  },
  {
    label: 'Community',
    text: 'Always hanging out in Drop-In Voice Lounges, polls, and late-night Skribbl lobbies.',
  },
];

const DEFAULT_EXTRAS: ProfileExtras = {
  vibe: '⚡ Building Mode',
  quest: 'Collaborating live in SyncStream workspaces',
  skills: ['React', 'TypeScript', 'WebRTC', 'Real-Time Sync'],
  githubHandle: '',
  websiteUrl: '',
};

const getStorageKey = (userId?: string) => `syncstream_profile_extras_${userId || 'guest'}`;

const loadExtras = (userId?: string): ProfileExtras => {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return DEFAULT_EXTRAS;
    const parsed = JSON.parse(raw) as Partial<ProfileExtras>;
    return {
      vibe: parsed.vibe || DEFAULT_EXTRAS.vibe,
      quest: parsed.quest ?? DEFAULT_EXTRAS.quest,
      skills: Array.isArray(parsed.skills) && parsed.skills.length > 0 ? parsed.skills : DEFAULT_EXTRAS.skills,
      githubHandle: parsed.githubHandle || '',
      websiteUrl: parsed.websiteUrl || '',
    };
  } catch {
    return DEFAULT_EXTRAS;
  }
};

export interface ProfileAboutCardProps {
  userId?: string;
  title: string;
  location: string;
  bio: string;
  localTimeLabel: string;
  isEditing: boolean;
  setIsEditing: (editing: boolean) => void;
  tempTitle: string;
  setTempTitle: (val: string) => void;
  tempLocation: string;
  setTempLocation: (val: string) => void;
  tempBio: string;
  setTempBio: (val: string) => void;
  onSaveBio: () => Promise<void>;
}

/**
 * Rich, expressive Developer/Creator Dossier card for the Profile Overview About Me section.
 */
export const ProfileAboutCard: React.FC<ProfileAboutCardProps> = ({
  userId,
  title,
  location,
  bio,
  localTimeLabel,
  isEditing,
  setIsEditing,
  tempTitle,
  setTempTitle,
  tempLocation,
  setTempLocation,
  tempBio,
  setTempBio,
  onSaveBio,
}) => {
  const [extras, setExtras] = useState<ProfileExtras>(() => loadExtras(userId));
  const [draftExtras, setDraftExtras] = useState<ProfileExtras>(() => loadExtras(userId));
  const [customSkill, setCustomSkill] = useState('');

  useEffect(() => {
    const loaded = loadExtras(userId);
    setExtras(loaded);
    setDraftExtras(loaded);
  }, [userId]);

  const persistExtras = (next: ProfileExtras) => {
    setExtras(next);
    setDraftExtras(next);
    try {
      localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
    } catch {
      // Ignore storage quota issues cleanly
    }
  };

  const handleCycleVibe = () => {
    const idx = VIBE_OPTIONS.indexOf(extras.vibe);
    const nextVibe = VIBE_OPTIONS[(idx + 1) % VIBE_OPTIONS.length];
    persistExtras({ ...extras, vibe: nextVibe });
  };

  const handleAddSkill = () => {
    const clean = customSkill.trim();
    if (!clean || draftExtras.skills.includes(clean) || draftExtras.skills.length >= 10) return;
    setDraftExtras({ ...draftExtras, skills: [...draftExtras.skills, clean] });
    setCustomSkill('');
  };

  const toggleSuggestedSkill = (skill: string) => {
    if (draftExtras.skills.includes(skill)) {
      setDraftExtras({
        ...draftExtras,
        skills: draftExtras.skills.filter((s) => s !== skill),
      });
    } else if (draftExtras.skills.length < 10) {
      setDraftExtras({ ...draftExtras, skills: [...draftExtras.skills, skill] });
    }
  };

  const handleSaveAll = async () => {
    persistExtras(draftExtras);
    await onSaveBio();
  };

  const normalizedWebsite = extras.websiteUrl
    ? extras.websiteUrl.startsWith('http://') || extras.websiteUrl.startsWith('https://')
      ? extras.websiteUrl
      : `https://${extras.websiteUrl}`
    : '';

  return (
    <section className="relative overflow-hidden glass-panel rounded-2xl p-6 border border-white/10 bg-gradient-to-br from-[#121629]/95 via-[#0e1120]/95 to-[#16112b]/95 shadow-[0_12px_40px_rgba(10,12,26,0.45)]">
      {/* Subtle Top Gradient Accent Strip & Corner Aura */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 opacity-85" />
      <div className="pointer-events-none -right-14 -top-14 absolute h-40 w-40 rounded-full bg-purple-600/15 blur-3xl" />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500/25 to-cyan-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shadow-inner">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white leading-tight">About Me</h3>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-purple-300/75">
              Creator Dossier
            </span>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setDraftExtras(extras);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-purple-500/20 border border-white/10 hover:border-purple-400/40 text-xs font-medium text-slate-200 transition-all cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-purple-300" />
            Edit About
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="relative space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Title / Role</label>
              <input
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                placeholder="e.g., Full Stack Developer"
                className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Location</label>
              <input
                type="text"
                value={tempLocation}
                onChange={(e) => setTempLocation(e.target.value)}
                placeholder="e.g., Bengaluru, India"
                className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-400">About / Bio</label>
              <div className="flex items-center gap-1.5">
                {BIO_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setTempBio(tpl.text)}
                    className="px-2 py-0.5 rounded bg-purple-500/15 hover:bg-purple-500/30 text-[10px] font-medium text-purple-300 border border-purple-400/25 transition-colors cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={tempBio}
              onChange={(e) => setTempBio(e.target.value)}
              placeholder="Tell others what you build, love, or are exploring right now..."
              className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 resize-none outline-none"
              rows={3}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1 block">Current Quest</label>
            <input
              type="text"
              value={draftExtras.quest}
              onChange={(e) => setDraftExtras({ ...draftExtras, quest: e.target.value })}
              placeholder="e.g., Shipping SyncStream features & pixel art"
              className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1.5 block">
              Tech Stack & Interests ({draftExtras.skills.length}/10)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {SUGGESTED_SKILLS.map((skill) => {
                const selected = draftExtras.skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSuggestedSkill(skill)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                      selected
                        ? 'bg-purple-500/25 text-purple-200 border-purple-400/50'
                        : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {selected ? `✓ ${skill}` : `+ ${skill}`}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add custom tag..."
                className="flex-1 bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {draftExtras.skills.some((s) => !SUGGESTED_SKILLS.includes(s)) && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {draftExtras.skills
                  .filter((s) => !SUGGESTED_SKILLS.includes(s))
                  .map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 text-[11px] font-medium"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => toggleSuggestedSkill(s)}
                        aria-label={`Remove ${s}`}
                        className="hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">GitHub Username</label>
              <input
                type="text"
                value={draftExtras.githubHandle}
                onChange={(e) => setDraftExtras({ ...draftExtras, githubHandle: e.target.value.replace(/^@/, '') })}
                placeholder="e.g., ASHISH-7142023"
                className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Website / Portfolio</label>
              <input
                type="text"
                value={draftExtras.websiteUrl}
                onChange={(e) => setDraftExtras({ ...draftExtras, websiteUrl: e.target.value })}
                placeholder="https://yoursite.dev"
                className="w-full bg-obsidian-900/90 border border-white/10 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-1.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
            >
              Save Dossier
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-1.5 bg-transparent border border-white/15 hover:bg-white/5 text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="relative space-y-4">
          {/* Role, Location, Clock & Interactive Vibe Pill */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-slate-200 font-medium">
              <Briefcase className="w-3.5 h-3.5 text-violet-400" />
              {title || 'SyncStream Member'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              {location || 'Remote'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-slate-300">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              {localTimeLabel}
            </span>
            <button
              type="button"
              onClick={handleCycleVibe}
              title="Click to switch vibe"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-purple-500/20 to-fuchsia-500/20 hover:from-purple-500/30 hover:to-fuchsia-500/30 border border-purple-400/35 text-xs font-semibold text-purple-200 transition-all cursor-pointer"
            >
              {extras.vibe}
            </button>
          </div>

          {/* Stylized Bio Quote Box */}
          <div className="relative rounded-xl bg-obsidian-900/65 border border-white/8 p-4 pl-5 overflow-hidden">
            <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-gradient-to-b from-purple-400 via-fuchsia-500 to-cyan-400" />
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {bio?.trim()
                ? bio
                : 'No bio added yet — click Edit About to craft your developer story.'}
            </p>
          </div>

          {/* Current Quest Pod */}
          {extras.quest && (
            <div className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-cyan-500/10 border border-indigo-400/20">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-300 shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300/80">
                  Current Quest
                </div>
                <div className="text-xs font-medium text-slate-200 truncate">{extras.quest}</div>
              </div>
              <Flame className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
            </div>
          )}

          {/* Tech Stack & Interests Pills */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Stack & Interests
            </div>
            <div className="flex flex-wrap gap-1.5">
              {extras.skills.map((skill, idx) => {
                const palette = [
                  'from-violet-500/15 to-purple-500/10 text-purple-200 border-purple-400/30',
                  'from-cyan-500/15 to-sky-500/10 text-cyan-200 border-cyan-400/30',
                  'from-emerald-500/15 to-teal-500/10 text-emerald-200 border-emerald-400/30',
                  'from-amber-500/15 to-orange-500/10 text-amber-200 border-amber-400/30',
                ][idx % 4];
                return (
                  <span
                    key={skill}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gradient-to-r border ${palette} transition-transform hover:-translate-y-0.5`}
                  >
                    {skill}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Social / Portfolio Quick Bar */}
          {(extras.githubHandle || normalizedWebsite) && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/5">
              {extras.githubHandle && (
                <a
                  href={`https://github.com/${extras.githubHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs text-slate-200 transition-colors"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                  @{extras.githubHandle}
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              )}
              {normalizedWebsite && (
                <a
                  href={normalizedWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs text-cyan-300 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Portfolio
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default ProfileAboutCard;
