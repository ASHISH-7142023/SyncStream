import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mic, Palette, ShieldCheck, MessageSquare, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import AppPreviewMockup from '../components/ui/AppPreviewMockup';
import CursorGrid from '../components/ui/CursorGrid';
import OAuthConnectModal from '../components/modals/OAuthConnectModal';
import { useToast } from '../context/ToastContext';

import { getAvatarsForGender } from '../utils/avatarHelper';
import {
  AVATAR_ACCENT_COLORS,
  formatPortraitAvatar,
  PORTRAIT_PRESETS,
} from '../utils/portraitAvatars';
import UserAvatar from '../components/ui/UserAvatar';
import AvatarPickerModal from '../components/modals/AvatarPickerModal';
import { useHealthCheck } from '../hooks/useHealthCheck';

/**
 * User registration page with form validation and error handling.
 */
const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
  const isBackendOnline = useHealthCheck(15000);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [gender, setGender] = useState('male');
  const [selectedAvatar, setSelectedAvatar] = useState(() =>
    formatPortraitAvatar(PORTRAIT_PRESETS[0].id, AVATAR_ACCENT_COLORS[2].hex)
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [oauthModal, setOauthModal] = useState<{ isOpen: boolean; provider: 'Google' | 'GitHub' }>({ isOpen: false, provider: 'Google' });
  const { addToast } = useToast();

  const getPasswordStrength = () => {
    if (!password) return 0;
    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    return strength;
  };

  const strength = getPasswordStrength();
  const strengthText = 
    strength === 0 ? '' :
    strength === 1 ? 'Weak' :
    strength === 2 ? 'Medium' :
    strength === 3 ? 'Strong' : 'Very Strong';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !username || !email || !password || !confirmPassword) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('You must agree to the Terms of Service.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const avatars = getAvatarsForGender(gender);
      const chosenAvatar = selectedAvatar || avatars[Math.floor(Math.random() * avatars.length)].emoji;
      
      await register(username, email, displayName, password, gender, chosenAvatar);
      const isInviteRedirect = redirectTarget?.pathname?.startsWith('/invite/');
      const nextUrl = isInviteRedirect && redirectTarget
        ? `${redirectTarget.pathname}${redirectTarget.search || ''}`
        : '/dashboard';
      navigate(nextUrl, { replace: Boolean(isInviteRedirect) });
    } catch (error: any) {
      console.error(error);
      let finalErrorMsg = 'Registration failed. Please check inputs.';
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        finalErrorMsg = 'Unable to connect to the server. Is the backend running?';
      } else if (error.response?.data?.message) {
        finalErrorMsg = error.response.data.message;
      } else if (error.response?.data?.error && typeof error.response.data.error === 'string') {
        finalErrorMsg = error.response.data.error;
      } else if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        finalErrorMsg = error.response.data.errors.map((e: any) => e.defaultMessage || e.msg).join(', ');
      } else if (error.message) {
        finalErrorMsg = error.message;
      }
      setErrorMsg(finalErrorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex text-[#e2e8f0] overflow-x-clip bg-[#050614] font-sans relative isolate">
      {/* Full-page interactive CursorGrid background */}
      <div className="absolute inset-0 pointer-events-none z-0" aria-hidden="true">
        <CursorGrid
          cellSize={60}
          color="#6b00d3"
          gridColor="#a78bfa"
          highlight="area"
          gridStyle="lines"
          radius={140}
          holdTime={400}
          fadeDuration={800}
          fillOpacity={0.06}
          gridOpacity={0.08}
          spotlight={0.6}
          clickPulse
        />
      </div>

      {/* LEFT COLUMN: Brand Presentation & Highlights (aligned to extreme left) */}
      <section className="hidden lg:flex lg:w-[58%] xl:w-[62%] 2xl:w-[64%] relative z-10 flex-col justify-between py-6 pl-4 pr-4 lg:pl-6 xl:py-8 xl:pl-8 xl:pr-6">
        {/* Header / Logo + Quick Nav */}
        <div className="relative z-10 text-left">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
              <SyncStreamLogo className="w-9 h-9" />
              <img src="/name.png" alt="SyncStream" className="h-9 w-40 object-contain shrink-0" />
            </div>
            <div className="flex items-center gap-6 text-base font-medium text-gray-200">
              <Link to="/" className="hover:text-white transition-colors">Home</Link>
              <Link to="/docs" className="hover:text-white transition-colors">Docs</Link>
              <Link to="/about" className="hover:text-white transition-colors">About Us</Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1b2336]/80 border border-white/10 text-sm text-[#cbd5e1]">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
              <span>Real-time • Secure • Scalable</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7C3AED]/15 border border-[#7C3AED]/30 text-sm text-[#c4b5fd]">
              <Lock className="w-3.5 h-3.5" /> AES-256-GCM E2EE
            </span>
          </div>

          <h1 className="text-4xl xl:text-[46px] font-bold leading-tight mb-3 text-white max-w-2xl">
            Create your account and start collaborating in{' '}
            <span className="text-gradient">real-time.</span>
          </h1>
          <p className="text-base xl:text-lg text-[#cbd5e1] max-w-2xl leading-relaxed">
            Join thousands of teams and communities using SyncStream for seamless communication, drop-in Voice Lounges, shared whiteboards, and encrypted direct rooms.
          </p>
        </div>

        {/* Middle Showcase Row: Tilted App Preview + Workspace Highlights */}
        <div className="relative z-10 my-4 flex-grow flex items-center gap-6 xl:gap-8">
          {/* Compact Preview Wrapper so Orbit Wheel stays cleanly inside the page */}
          <div className="relative w-full max-w-[540px] xl:max-w-[560px] shrink-0 py-5 px-4">
            <div className="absolute inset-0 pointer-events-none overflow-visible z-0 flex items-center justify-center">
              <svg className="w-full h-full overflow-visible opacity-60 animate-[spin_120s_linear_infinite]" viewBox="0 0 100 100" preserveAspectRatio="none">
                <ellipse
                  cx="50"
                  cy="50"
                  rx="49"
                  ry="48"
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="0.35"
                  strokeDasharray="1.6 1.4"
                  className="opacity-80"
                />
                <ellipse
                  cx="50"
                  cy="50"
                  rx="45"
                  ry="44"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="0.25"
                  strokeDasharray="2.5 1.8"
                  className="opacity-55"
                />
              </svg>
            </div>

            {/* Floating Border Badges */}
            <div className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#8b5cf6]/25 border border-[#8b5cf6]/40 rounded-full items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(139,92,246,0.3)] animate-bounce z-20 select-none">
              💬
            </div>
            <div className="hidden sm:flex absolute right-0 top-1/3 w-10 h-10 bg-[#10b981]/25 border border-[#10b981]/40 rounded-full items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(16,185,129,0.3)] animate-pulse z-20 select-none">
              ⚡
            </div>
            <div className="hidden sm:flex absolute bottom-1 left-1/3 w-10 h-10 bg-[#3b82f6]/25 border border-[#3b82f6]/40 rounded-full items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(59,130,246,0.3)] z-20 select-none">
              🛡️
            </div>

            <div className="w-full transform -rotate-2 hover:rotate-0 transition-transform duration-500 relative z-10">
              <AppPreviewMockup
                variant="auth"
                onActionNotice={(msg) => addToast(msg, 'info')}
              />
            </div>
          </div>

          {/* Related SyncStream Highlights filling the center space */}
          <div className="hidden xl:flex flex-col gap-3 flex-1 min-w-[240px] max-w-[330px] text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#a78bfa] px-1">
              Inside SyncStream
            </div>
            {[
              {
                icon: <Mic className="w-4.5 h-4.5 text-emerald-400" />,
                bg: 'bg-emerald-500/15 border-emerald-500/25',
                title: 'Drop-In Voice Lounges',
                desc: 'Hop into always-on audio channels and Push-to-Talk with one click.',
              },
              {
                icon: <Lock className="w-4.5 h-4.5 text-[#a78bfa]" />,
                bg: 'bg-[#7C3AED]/15 border-[#7C3AED]/25',
                title: 'Zero-Knowledge E2EE',
                desc: 'Direct Messages & media sealed locally with AES-256-GCM.',
              },
              {
                icon: <Palette className="w-4.5 h-4.5 text-sky-400" />,
                bg: 'bg-sky-500/15 border-sky-500/25',
                title: 'Whiteboard & Skribbl.io',
                desc: 'Collaborate on live canvases, instant Polls & multiplayer games.',
              },
              {
                icon: <ShieldCheck className="w-4.5 h-4.5 text-amber-400" />,
                bg: 'bg-amber-500/15 border-amber-500/25',
                title: 'TOTP 2FA & RBAC',
                desc: 'Authenticator 2FA, private invite rooms & custom moderation.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-xl bg-[#0f111a]/80 border border-white/10 backdrop-blur-md flex items-start gap-3.5 hover:border-[#7C3AED]/40 transition-colors"
              >
                <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.bg}`}>
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-[13px] text-[#cbd5e1] leading-snug mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Feature List */}
        <div className="relative z-10 grid grid-cols-3 gap-5 mt-3 text-left">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <MessageSquare className="w-5 h-5 text-[#a78bfa]" />
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Real-time Messaging</h3>
              <p className="text-sm text-[#cbd5e1]">Instant message delivery with WebSocket technology.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <Lock className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Secure &amp; Private</h3>
              <p className="text-sm text-[#cbd5e1]">Enterprise-grade security with end-to-end protection.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <Users className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Built for Teams</h3>
              <p className="text-sm text-[#cbd5e1]">Organize conversations in rooms and collaborate effortlessly.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 mt-4 text-sm text-[#94a3b8] text-left">
          © 2027 SyncStream. All rights reserved.
        </div>
      </section>

      {/* RIGHT COLUMN: Registration Form (aligned to extreme right on desktop) */}
      <section className="w-full lg:w-[42%] xl:w-[38%] 2xl:w-[36%] flex items-center justify-center lg:justify-end p-5 sm:p-8 lg:pl-2 lg:pr-4 xl:pr-6 relative z-10">
        <div className="w-full max-w-[480px] glass-panel rounded-2xl p-6 sm:p-8 shadow-2xl text-left animate-fade-in-up">
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-6 cursor-pointer" onClick={() => navigate('/')}>
            <SyncStreamLogo className="w-8 h-8" />
            <img src="/name.png" alt="SyncStream" className="h-8 w-36 object-contain shrink-0" />
          </div>

          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">Create your account</h2>
            <p className="text-base text-[#cbd5e1]">Already have an account? <Link className="text-[#a78bfa] hover:underline font-medium" to="/login">Log in</Link></p>
          </div>

          {/* Social Logins */}
          <div className="space-y-3 mb-5">
            <button 
              onClick={() => setOauthModal({ isOpen: true, provider: 'Google' })}
              type="button"
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-white/5 bg-[#1b2336] hover:bg-[#252d41] transition-colors text-white text-base font-semibold cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
              </svg>
              Continue with Google
            </button>
            <button 
              onClick={() => setOauthModal({ isOpen: true, provider: 'GitHub' })}
              type="button"
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-white/5 bg-[#1b2336] hover:bg-[#252d41] transition-colors text-white text-base font-semibold cursor-pointer"
            >
              <svg aria-hidden="true" className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fillRule="evenodd"></path>
              </svg>
              Continue with GitHub
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center mb-5">
            <div className="flex-grow border-t border-white/10"></div>
            <span className="flex-shrink-0 px-4 text-[#94a3b8] text-sm bg-transparent relative z-10">or</span>
            <div className="flex-grow border-t border-white/10"></div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl mb-4">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Display Name */}
            <div>
              <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="displayName">Display Name <span className="text-red-500">*</span></label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                  👤
                </div>
                <input 
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent placeholder-[#94a3b8]/60 text-white outline-none" 
                  id="displayName" 
                  placeholder="John Doe" 
                  type="text" 
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="username">Username <span className="text-red-500">*</span></label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                  @
                </div>
                <input 
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 pl-10 pr-10 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent placeholder-[#94a3b8]/60 text-white outline-none" 
                  id="username" 
                  placeholder="johndoe"
                  type="text" 
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                {username.length >= 3 && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#10b981]">
                    ✓
                  </div>
                )}
              </div>
              <p className="text-xs text-[#94a3b8] mt-1.5">3-30 characters, letters, numbers and underscores only.</p>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="email">Email Address <span className="text-red-500">*</span></label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                  ✉
                </div>
                <input 
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 pl-10 pr-10 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent placeholder-[#94a3b8]/60 text-white outline-none" 
                  id="email" 
                  type="email" 
                  required
                  placeholder="john.doe@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {email.includes('@') && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#10b981]">
                    ✓
                  </div>
                )}
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="password">Password <span className="text-red-500">*</span></label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                  🔒
                </div>
                <input 
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 pl-10 pr-11 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent placeholder-[#94a3b8]/60 text-white outline-none" 
                  id="password" 
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94a3b8] hover:text-white" 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-[#94a3b8] mt-1.5">At least 8 characters with letters, numbers and symbols.</p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="confirmPassword">Confirm Password <span className="text-red-500">*</span></label>
              <div className="relative mb-2">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                  🔒
                </div>
                <input 
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 pl-10 pr-16 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent placeholder-[#94a3b8]/60 text-white outline-none" 
                  id="confirmPassword" 
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center gap-2">
                  <button 
                    className="text-[#94a3b8] hover:text-white" 
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  {password === confirmPassword && password.length > 0 && (
                    <span className="text-[#10b981] font-semibold text-base">✓</span>
                  )}
                </div>
              </div>

              {/* Password Strength Meter */}
              {password.length > 0 && (
                <div className="space-y-1.5 pt-1.5">
                  <div className="flex gap-1.5 h-1.5">
                    <div className={`flex-1 rounded ${strength >= 1 ? 'bg-green-500' : 'bg-zinc-800'}`}></div>
                    <div className={`flex-1 rounded ${strength >= 2 ? 'bg-green-500' : 'bg-zinc-800'}`}></div>
                    <div className={`flex-1 rounded ${strength >= 3 ? 'bg-green-500' : 'bg-zinc-800'}`}></div>
                    <div className={`flex-1 rounded ${strength >= 4 ? 'bg-green-500' : 'bg-zinc-800'}`}></div>
                    <div className="flex-1 rounded bg-zinc-800"></div>
                  </div>
                  <p className={`text-xs font-semibold text-left ${strength >= 3 ? 'text-green-500' : strength >= 2 ? 'text-yellow-500' : 'text-red-400'}`}>
                    {strengthText} password
                  </p>
                </div>
              )}
            </div>

            {/* Avatar style + Gender selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-sm font-semibold text-[#cbd5e1] tracking-wide mb-1.5" htmlFor="gender">Style Category</label>
                <select 
                  id="gender" 
                  value={gender}
                  onChange={(e) => {
                    const nextGender = e.target.value;
                    setGender(nextGender);
                    const pool = getAvatarsForGender(nextGender);
                    if (pool.length > 0) {
                      setSelectedAvatar(pool[Math.floor(Math.random() * pool.length)].emoji);
                    }
                  }}
                  className="w-full bg-[#1b2336] border border-white/10 rounded-xl py-2.5 px-3 text-base focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent text-white outline-none cursor-pointer"
                >
                  <option value="male">Male ♂</option>
                  <option value="female">Female ♀</option>
                  <option value="other">Other / Sci-Fi</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 bg-[#1b2336] border border-white/10 rounded-xl px-3 py-1.5">
                <UserAvatar username={username || displayName || 'NewUser'} avatar={selectedAvatar} className="w-9 h-9" />
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(true)}
                  className="flex-1 text-right text-sm font-semibold text-[#a78bfa] hover:text-white transition-colors cursor-pointer"
                >
                  Pick Avatar (50+) →
                </button>
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-start gap-3 mt-5">
              <div className="flex items-center h-5 mt-0.5">
                <input 
                  type="checkbox"
                  id="terms" 
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-5 h-5 rounded bg-[#1b2336] border-white/20 text-[#6d28d9] focus:ring-[#6d28d9] focus:ring-offset-[#050614]"
                />
              </div>
              <div className="text-sm text-[#cbd5e1] leading-snug text-left">
                <label htmlFor="terms">I agree to the <a onClick={(e) => { e.preventDefault(); addToast("SyncStream Terms of Service: By registering, you agree to respect our code of conduct and service quotas.", "info"); }} className="text-[#a78bfa] hover:underline cursor-pointer" href="#terms">Terms of Service</a> and <a onClick={(e) => { e.preventDefault(); addToast("SyncStream Privacy Policy: We secure your email and profile configurations natively using JWT and encrypted MongoDB clusters.", "info"); }} className="text-[#a78bfa] hover:underline cursor-pointer" href="#privacy">Privacy Policy</a></label>
              </div>
            </div>

            <button 
              type="submit"
              disabled={submitting || !isBackendOnline}
              className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-[0_0_20px_rgba(109,40,217,0.3)] text-lg font-semibold text-white bg-gradient-to-r from-[#6d28d9] to-[#7c3aed] hover:from-[#5b21b6] hover:to-[#6d28d9] transition-all hover:scale-[1.01] active:scale-[0.99] mt-5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? 'Registering...' : !isBackendOnline ? 'Server Offline' : 'Create Account'}
            </button>

            <div className="text-center text-xs text-[#94a3b8] mt-3 leading-normal">
              By creating an account, you agree to our <a onClick={(e) => { e.preventDefault(); addToast("SyncStream Terms of Service: By registering, you agree to respect our code of conduct and service quotas.", "info"); }} className="text-zinc-300 hover:underline cursor-pointer" href="#terms">Terms of Service</a> and <a onClick={(e) => { e.preventDefault(); addToast("SyncStream Privacy Policy: We secure your email and profile configurations natively using JWT and encrypted MongoDB clusters.", "info"); }} className="text-zinc-300 hover:underline cursor-pointer" href="#privacy">Privacy Policy</a>.
            </div>
          </form>
        </div>
      </section>

      <OAuthConnectModal 
        isOpen={oauthModal.isOpen} 
        onClose={() => setOauthModal(prev => ({ ...prev, isOpen: false }))} 
        provider={oauthModal.provider} 
      />

      <AvatarPickerModal
        isOpen={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        currentAvatar={selectedAvatar}
        username={username || displayName || 'NewUser'}
        allowDisplayNameEdit={false}
        onSave={(newAvatar) => setSelectedAvatar(newAvatar)}
      />
    </div>
  );
};

export default RegisterPage;

