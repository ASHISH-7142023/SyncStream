import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mic, Palette, ShieldCheck, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import AppPreviewMockup from '../components/ui/AppPreviewMockup';
import CursorGrid from '../components/ui/CursorGrid';
import OAuthConnectModal from '../components/modals/OAuthConnectModal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useHealthCheck } from '../hooks/useHealthCheck';

/**
 * Authentication page for existing users.
 */
const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
  const { addToast } = useToast();
  const isBackendOnline = useHealthCheck(15000);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [oauthModal, setOauthModal] = useState<{ isOpen: boolean; provider: 'Google' | 'GitHub' }>({ isOpen: false, provider: 'Google' });
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    if (requiresTwoFactor && !twoFactorCode.trim()) {
      setErrorMsg('Please enter your 6-digit authentication code.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      await login(email, password, requiresTwoFactor ? twoFactorCode.trim() : undefined);
      const isInviteRedirect = redirectTarget?.pathname?.startsWith('/invite/');
      const nextUrl = isInviteRedirect && redirectTarget
        ? `${redirectTarget.pathname}${redirectTarget.search || ''}`
        : '/dashboard';
      navigate(nextUrl, { replace: Boolean(isInviteRedirect) });
    } catch (error: any) {
      console.error(error);
      if (error.response?.data?.requiresTwoFactor) {
        setRequiresTwoFactor(true);
      }
      let finalErrorMsg = 'Login failed. Please check your credentials.';
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        finalErrorMsg = 'Unable to connect to the server. Is the backend running?';
      } else if (error.response?.data?.message) {
        finalErrorMsg = error.response.data.message;
      } else if (error.response?.data?.error && typeof error.response.data.error === 'string') {
        finalErrorMsg = error.response.data.error;
      } else if (error.message) {
        finalErrorMsg = error.message;
      }
      setErrorMsg(finalErrorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) return;
    setForgotLoading(true);
    try {
      const res = await api.post('/api/auth/forgot-password', { identifier: forgotIdentifier.trim() });
      addToast(res.data?.message || 'Reset code requested.', 'info');
      setForgotStep('reset');
    } catch (err: any) {
      addToast(err?.response?.data?.message || 'Unable to process reset request.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim() || !resetCode.trim() || resetNewPassword.length < 8) {
      addToast('Enter the 6-digit code and a password of at least 8 characters.', 'error');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await api.post('/api/auth/reset-password', {
        identifier: forgotIdentifier.trim(),
        code: resetCode.trim(),
        newPassword: resetNewPassword,
      });
      addToast(res.data?.message || 'Password reset successfully.', 'success');
      setForgotModalOpen(false);
      setForgotStep('request');
      setResetCode('');
      setResetNewPassword('');
    } catch (err: any) {
      addToast(err?.response?.data?.message || 'Invalid or expired reset code.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex text-[#e2e8f0] overflow-x-clip bg-[#050614] font-sans relative">
      {/* Full-page interactive CursorGrid background */}
      <div className="absolute inset-0 pointer-events-none z-0">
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

      {/* LEFT COLUMN: Brand presentation & Highlights */}
      <div className="hidden lg:flex lg:w-[58%] xl:w-[63%] 2xl:w-[65%] relative z-10 flex-col justify-between py-6 px-8 xl:py-8 xl:px-10">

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

          <h1 className="text-4xl xl:text-[46px] font-bold leading-tight mb-3 text-white">
            Welcome back! Let&apos;s pick up the{' '}
            <span className="text-gradient">conversation.</span>
          </h1>
          <p className="text-base xl:text-lg text-[#cbd5e1] max-w-2xl leading-relaxed">
            SyncStream brings teams together with instant messaging, drop-in Voice Lounges, P2P video calls, shared whiteboards, and end-to-end encrypted direct rooms.
          </p>
        </div>

        {/* Middle Showcase Row: Tilted App Preview + Workspace Highlights */}
        <div className="relative z-10 my-4 flex-grow flex items-center gap-6 xl:gap-8">
          {/* Compact Preview Wrapper so Orbit Wheel stays cleanly inside the page */}
          <div className="relative w-full max-w-[540px] xl:max-w-[560px] shrink-0 py-5 px-4">
            {/* Compact Orbit Rings tightly hugging the preview card */}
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

        {/* Features List */}
        <div className="relative z-10 grid grid-cols-3 gap-5 mt-3 text-left">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <svg className="w-5 h-5 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Instant Messaging</h3>
              <p className="text-sm text-[#cbd5e1]">Send and receive messages in real-time.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Online Presence</h3>
              <p className="text-sm text-[#cbd5e1]">See who&apos;s online and active in your rooms.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#252d41] flex items-center justify-center shrink-0 border border-white/5">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h3 className="text-white text-base font-semibold mb-0.5">Vanish Mode &amp; Media</h3>
              <p className="text-sm text-[#cbd5e1]">10s self-destruct chats &amp; 25 MB files.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 mt-4 text-sm text-[#94a3b8] text-left">
          © 2027 SyncStream. All rights reserved.
        </div>
      </div>

      {/* RIGHT COLUMN: Login Form (aligned to extreme right on desktop) */}
      <div className="w-full lg:w-[42%] xl:w-[37%] 2xl:w-[35%] flex items-center justify-center lg:justify-end p-6 sm:p-10 lg:pl-2 lg:pr-6 xl:pr-8 relative z-10">
        <div className="w-full max-w-[480px] glass-panel p-8 sm:p-9 rounded-2xl relative z-10 shadow-2xl text-left animate-fade-in-up">
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-8 cursor-pointer animate-fade-in-up animation-delay-100" onClick={() => navigate('/')}>
            <SyncStreamLogo className="w-8 h-8" />
            <img src="/name.png" alt="SyncStream" className="h-8 w-36 object-contain shrink-0" />
          </div>

          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Log in to your account</h2>
            <p className="text-base text-[#cbd5e1]">Welcome back! Please enter your details.</p>
          </div>

          {/* Social Logins */}
          <div className="space-y-3 mb-6">
            <button
              onClick={() => setOauthModal({ isOpen: true, provider: 'Google' })}
              type="button"
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-[#1b2336] hover:bg-[#252d41] border border-white/5 transition-colors text-white text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/50 cursor-pointer"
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
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-[#1b2336] hover:bg-[#252d41] border border-white/5 transition-colors text-white text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/50 cursor-pointer"
            >
              <svg aria-hidden="true" className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fillRule="evenodd"></path>
              </svg>
              Continue with GitHub
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center mb-6">
            <div className="flex-grow border-t border-white/10"></div>
            <span className="flex-shrink-0 px-4 text-[#94a3b8] text-sm bg-transparent relative z-10">or</span>
            <div className="flex-grow border-t border-white/10"></div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl mb-4">
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-base font-medium text-[#e2e8f0] mb-2" htmlFor="email">Email or Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-[#94a3b8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                  </svg>
                </div>
                <input
                  type="text"
                  id="email"
                  name="email"
                  placeholder="username or john.doe@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-[#1b2336] border border-white/10 rounded-xl text-white placeholder-[#94a3b8] focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent transition-all outline-none text-base"
                />
              </div>
            </div>

            <div>
              <label className="block text-base font-medium text-[#e2e8f0] mb-2" htmlFor="password">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-[#94a3b8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder="••••••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-12 py-3 bg-[#1b2336] border border-white/10 rounded-xl text-white placeholder-[#94a3b8] focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent transition-all outline-none text-base"
                />
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[#94a3b8] hover:text-white focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {requiresTwoFactor && (
              <div>
                <label className="block text-base font-medium text-[#e2e8f0] mb-2" htmlFor="two-factor-code">
                  Two-Factor Authentication Code
                </label>
                <input
                  type="text"
                  id="two-factor-code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit TOTP code"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  className="block w-full px-4 py-3 bg-[#1b2336] border border-[#6d28d9]/60 rounded-xl text-white placeholder-[#94a3b8] focus:ring-2 focus:ring-[#6d28d9] focus:border-transparent transition-all outline-none text-base tracking-widest"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember-me"
                  name="remember-me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded bg-[#1b2336] border-white/20 text-[#6d28d9] focus:ring-[#6d28d9]/50 focus:ring-offset-[#060e20] transition-colors"
                />
                <label className="ml-2 block text-base text-[#e2e8f0] cursor-pointer" htmlFor="remember-me">Remember me</label>
              </div>
              <div className="flex justify-end">
                <a
                  onClick={(e) => {
                    e.preventDefault();
                    setForgotIdentifier(email);
                    setForgotStep('request');
                    setForgotModalOpen(true);
                  }}
                  className="text-base font-medium text-[#818cf8] hover:text-[#a78bfa] transition-colors cursor-pointer"
                  href="#forgot"
                >
                  Forgot password?
                </a>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isBackendOnline}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-lg font-semibold text-white btn-gradient focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#6d28d9] focus:ring-offset-[#060e20] transition-all hover:scale-[1.02] active:scale-[0.98] mt-6 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? 'Authenticating...' : !isBackendOnline ? 'Server Offline' : 'Log In →'}
            </button>
          </form>

          {/* Security Notice */}
          <div className="mt-6 p-4 rounded-xl bg-[#1b2336] border border-white/5 flex items-center gap-3">
            <div className="shrink-0">
              <svg className="w-5 h-5 text-[#818cf8]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
            </div>
            <p className="text-left text-sm text-[#cbd5e1] leading-relaxed">
              We never share your data with third parties. Read our <a onClick={(e) => { e.preventDefault(); addToast("SyncStream Privacy Policy: We secure your email and profile configurations natively using JWT and encrypted MongoDB clusters.", "info"); }} className="text-[#818cf8] hover:underline cursor-pointer" href="#privacy">Privacy Policy</a> to learn more.
            </p>
          </div>

          <div className="mt-6 text-center">
            <p className="text-base text-[#cbd5e1]">
              Don't have an account? <Link to="/register" state={location.state} className="font-medium text-[#818cf8] hover:text-[#a78bfa] transition-colors">Sign up</Link>
            </p>
          </div>
        </div>
      </div>

      <OAuthConnectModal
        isOpen={oauthModal.isOpen}
        onClose={() => setOauthModal(prev => ({ ...prev, isOpen: false }))}
        provider={oauthModal.provider}
      />

      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0f172a] border border-white/10 rounded-2xl p-6 shadow-2xl text-left">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Reset Password</h3>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {forgotStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Enter your account username or email address to generate a 6-digit password reset code.
                </p>
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="Username or email"
                  className="w-full px-3.5 py-2.5 bg-[#1b2336] border border-white/10 rounded-xl text-sm text-white outline-none focus:border-[#818cf8]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep('reset')}
                    className="px-3 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Already have a code?
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 rounded-xl bg-[#6d28d9] hover:bg-[#5b21b6] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {forgotLoading ? 'Requesting...' : 'Send Reset Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="Username or email"
                  className="w-full px-3.5 py-2.5 bg-[#1b2336] border border-white/10 rounded-xl text-sm text-white outline-none focus:border-[#818cf8]"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-digit reset code"
                  className="w-full px-3.5 py-2.5 bg-[#1b2336] border border-white/10 rounded-xl text-sm text-white outline-none focus:border-[#818cf8]"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="New password (min 8 characters)"
                  className="w-full px-3.5 py-2.5 bg-[#1b2336] border border-white/10 rounded-xl text-sm text-white outline-none focus:border-[#818cf8]"
                />
                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setForgotStep('request')}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    ← Request new code
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 rounded-xl bg-[#6d28d9] hover:bg-[#5b21b6] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {forgotLoading ? 'Updating...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;

