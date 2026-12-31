import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Zap,
  Mic,
  Video,
  Palette,
  Gamepad2,
  Flame,
  Lock,
  ShieldCheck,
  Users,
  Check,
  BookOpen,
  ArrowRight,
  Terminal,
  Server,
} from 'lucide-react';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import AppPreviewMockup from '../components/ui/AppPreviewMockup';
import CursorGrid from '../components/ui/CursorGrid';
import GitHubStarsButton from '../components/ui/GitHubStarsButton';
import { AvatarCircles } from '../components/ui/avatar-circles';
import { useToast } from '../context/ToastContext';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [showDemoVideo, setShowDemoVideo] = useState(false);
  const [annualBilling, setAnnualBilling] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (!showDemoVideo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDemoVideo(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDemoVideo]);

  const features = [
    {
      title: 'Real-Time Messaging & Threads',
      desc: 'STOMP over WebSockets + Redis Pub/Sub with threaded replies, reactions, bookmarks, pinned messages, unread counts, and typing indicators.',
      icon: <Zap className="w-6 h-6" />,
    },
    {
      title: 'Drop-In Voice Lounges',
      desc: 'Discord-style always-on voice lounges showing live speaker avatars, one-click join/leave dock, mute/deafen controls, and Push-to-Talk.',
      icon: <Mic className="w-6 h-6" />,
    },
    {
      title: 'P2P WebRTC Video & Screen Share',
      desc: 'Direct peer-to-peer video calls and screen sharing with configurable STUN/TURN relays and scrollable multitasking during calls.',
      icon: <Video className="w-6 h-6" />,
    },
    {
      title: 'Collaborative Shared Whiteboard',
      desc: 'Real-time multi-user drawing canvas synced cleanly across room members with persistent session state inside any workspace.',
      icon: <Palette className="w-6 h-6" />,
    },
    {
      title: 'Live Polls, Tic-Tac-Toe & Skribbl.io',
      desc: 'Launch interactive room polls with live vote percentages, challenge friends or SyncBot in Tic-Tac-Toe, or start /skribbl Draw & Guess.',
      icon: <Gamepad2 className="w-6 h-6" />,
    },
    {
      title: 'Voice Notes, Vanish Mode & Media',
      desc: 'Record inline audio voice notes, upload up to 25 MB via MongoDB GridFS, browse image galleries, and toggle 10s self-destructing Vanish Mode.',
      icon: <Flame className="w-6 h-6" />,
    },
    {
      title: 'End-to-End Encryption (E2EE)',
      desc: 'Client-side WebCrypto AES-256-GCM encryption for Direct Messages and media attachments so servers only route sealed ciphertext.',
      icon: <Lock className="w-6 h-6" />,
    },
    {
      title: 'Auth, TOTP 2FA & Account Recovery',
      desc: 'JWT sessions, RFC 6238 authenticator-app 2FA, 6-digit password reset recovery, custom animal avatars, and live presence status.',
      icon: <ShieldCheck className="w-6 h-6" />,
    },
    {
      title: 'Rooms, RBAC, Webhooks & Push',
      desc: 'Public & Private lock-protected rooms, shareable invite codes, custom roles, slow mode, mute/ban moderation, webhooks, and VAPID Web Push.',
      icon: <Users className="w-6 h-6" />,
    },
  ];

  const pricingPlans = [
    {
      name: 'Starter Community',
      badge: 'Free Forever',
      monthlyPrice: '₹0',
      annualPrice: '₹0',
      period: '/ month',
      description: 'Everything individuals and study/dev groups need for instant collaboration.',
      features: [
        'Unlimited Public Rooms & Threads',
        'Drop-In Voice Lounges & P2P Calls',
        'E2EE Direct Messages (AES-256-GCM)',
        'Polls, Tic-Tac-Toe & Skribbl.io',
        'Vanish Mode & Voice Notes',
        'Up to 25 MB per file (5 GB storage)',
      ],
      cta: 'Get Started Free',
      highlighted: false,
      onClick: () => navigate('/register'),
    },
    {
      name: 'Pro Team',
      badge: 'Most Popular',
      monthlyPrice: '₹499',
      annualPrice: '₹399',
      period: '/ month',
      billedNote: annualBilling ? 'Billed ₹4,788/year (Save ₹1,200)' : 'Inclusive of core collaboration tools',
      description: 'Built for growing engineering teams, creators, and active communities.',
      features: [
        'Everything in Starter Community',
        'Unlimited Private Invite-Only Rooms',
        'Persistent Collaborative Whiteboards',
        'Custom Room Roles & Slow Mode',
        'Dedicated TURN Relay Priority for Calls',
        '50 GB GridFS Media & Custom Emojis',
      ],
      cta: 'Start Pro Workspace',
      highlighted: true,
      onClick: () => navigate('/register'),
    },
    {
      name: 'Enterprise Cluster',
      badge: 'Custom Scale',
      monthlyPrice: '₹2,499',
      annualPrice: '₹1,999',
      period: '/ month',
      billedNote: annualBilling ? 'Billed ₹23,988/year per workspace' : 'Multi-node Redis & Atlas ready',
      description: 'Dedicated scaling, compliance controls, and priority onboarding.',
      features: [
        'Everything in Pro Team',
        'Multi-Node Redis Pub/Sub Scaling',
        'Enforced Organization TOTP 2FA',
        'Outgoing Room Webhooks & Activity Audit',
        'Unlimited GridFS Storage & Backups',
        'Priority Indian IST Support & SLA',
      ],
      cta: 'Contact Sales',
      highlighted: false,
      onClick: () =>
        addToast('Enterprise inquiries: reach out to help@syncstream.dev for dedicated INR GST invoicing.', 'info'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#050614] text-[#F3F4F6] flex flex-col font-sans antialiased relative overflow-x-clip">

      {/* Interactive React Bits CursorGrid background */}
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

      {/* Header bar */}
      <header className="relative z-50 w-full border-b border-white/5 bg-[#050614]/80 backdrop-blur-md sticky top-0">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[88px]">
            {/* Logo */}
            <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => navigate('/')}>
              <SyncStreamLogo className="w-11 h-11" />
              <img src="/name.png" alt="SyncStream" className="h-11 w-52 object-contain shrink-0" />
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#features">Features</a>
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#how">How It Works</a>
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#pricing">Pricing</a>
              <Link to="/about" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">About Us</Link>
              <Link to="/docs" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">Docs</Link>
            </nav>

            {/* Header action buttons */}
            <div className="hidden md:flex items-center gap-3">
              <GitHubStarsButton repo="ASHISH-7142023/SyncStream" />
              <Link to="/login" className="text-sm font-medium text-gray-300 hover:text-white px-4 py-2 rounded-lg border border-white/10 hover:border-white/20 transition-all">Login</Link>
              <Link to="/register" className="text-sm font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] px-5 py-2.5 rounded-lg transition-all shadow-[0_0_15px_rgba(124,58,237,0.5)]">Get Started Free</Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main hero space */}
      <main className="flex-grow relative z-10">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 lg:pt-16 pb-24 text-left">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">

            {/* Hero Left content block */}
            <div className="flex flex-col gap-8 max-w-2xl lg:col-span-5 lg:-translate-x-1 xl:-translate-x-2">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#7C3AED]/30 bg-[#7C3AED]/10 w-fit">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span className="text-xs font-medium text-[#c4b5fd]">Real-time • Secure • Scalable</span>
              </div>

              {/* Headline */}
              <div className="space-y-6">
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.1]">
                  Real-time<br />
                  <span className="text-gradient">collaboration.</span><br />
                  Without the waiting.
                </h1>
                <p className="text-lg sm:text-xl text-gray-400 leading-relaxed max-w-lg">
                  SyncStream connects teams and communities through room-based messaging with blazing fast performance and enterprise-grade reliability.
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-4">
                <button onClick={() => navigate('/register')} className="flex items-center gap-2 text-white bg-[#7C3AED] hover:bg-[#6D28D9] px-6 py-3.5 rounded-xl font-medium transition-all shadow-[0_0_20px_rgba(124,58,237,0.4)]">
                  Get Started Free
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                </button>
                <button
                  onClick={() => setShowDemoVideo(true)}
                  className="flex items-center gap-2 text-white bg-transparent border border-white/10 hover:bg-white/5 px-6 py-3.5 rounded-xl font-medium transition-all cursor-pointer"
                >
                  <svg className="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"></path></svg>
                  Watch Demo
                </button>
              </div>

              {/* Social Proof metrics */}
              <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                <AvatarCircles
                  className="-space-x-3"
                  numPeople={10000}
                  countLabel="10K+"
                  avatarUrls={[
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Alex Johnson',
                      fallbackText: 'AJ',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Sarah Wilson',
                      fallbackText: 'SW',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'David Brown',
                      fallbackText: 'DB',
                    },
                    {
                      imageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&h=100&q=80',
                      alt: 'Emily Davis',
                      fallbackText: 'ED',
                    },
                  ]}
                />
                <div className="text-sm text-gray-400">
                  Join 10,000+ teams already<br />collaborating on SyncStream
                </div>
              </div>
            </div>

            {/* Hero Right: Product chat preview mockup */}
            <div className="relative w-full max-w-[1000px] xl:max-w-[1060px] 2xl:max-w-[1120px] lg:col-span-7 lg:ml-auto lg:mr-8 xl:mr-12 lg:translate-x-2 xl:translate-x-3">

              {/* Glowing Orbit Rings (Connecting floating badges) */}
              <div className="absolute -inset-3 pointer-events-none overflow-visible z-0">
                <svg className="w-full h-full overflow-visible opacity-65 animate-[spin_120s_linear_infinite]" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* Outer Orbit connecting the badges */}
                  <ellipse 
                    cx="50" 
                    cy="50" 
                    rx="56" 
                    ry="54.5" 
                    fill="none" 
                    stroke="#8b5cf6" 
                    strokeWidth="0.35" 
                    strokeDasharray="1.6 1.4"
                    className="opacity-85"
                  />
                  {/* Inner Orbit for depth */}
                  <ellipse 
                    cx="50" 
                    cy="50" 
                    rx="52.5" 
                    ry="51" 
                    fill="none" 
                    stroke="#10b981" 
                    strokeWidth="0.28" 
                    strokeDasharray="2.5 1.8"
                    className="opacity-65"
                  />
                </svg>
              </div>

              {/* Floating Badges */}
              <div className="hidden sm:flex absolute -left-8 top-1/2 -translate-y-1/2 w-12 h-12 bg-[#8b5cf6]/20 border border-[#8b5cf6]/30 rounded-full items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(139,92,246,0.3)] animate-bounce z-20 select-none">
                💬
              </div>
              <div className="absolute -right-6 top-1/3 w-12 h-12 bg-[#10b981]/20 border border-[#10b981]/30 rounded-full flex items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(16,185,129,0.3)] animate-pulse z-20 select-none">
                ⚡
              </div>
              <div className="absolute -bottom-6 left-1/3 w-12 h-12 bg-[#3b82f6]/20 border border-[#3b82f6]/30 rounded-full flex items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(59,130,246,0.3)] z-20 select-none" style={{ animationDelay: '0.5s' }}>
                🛡️
              </div>

              <div className="relative w-full z-10">
                <AppPreviewMockup
                  variant="landing"
                  onActionNotice={(msg) => addToast(msg, 'info')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <section id="features" className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 mt-24 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#7C3AED]/15 text-[#c4b5fd] border border-[#7C3AED]/30 mb-4">
              Everything Included
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Every tool your team needs in one real-time workspace
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              From drop-in Voice Lounges and E2EE Direct Messages to shared Whiteboards, Polls, and Skribbl.io.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="glass-panel p-7 rounded-2xl flex flex-col items-center text-center hover:bg-white/5 transition-all duration-300 hover:translate-y-[-4px] group border border-white/5 bg-[#0f111a]/75">
                <div className="w-14 h-14 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform text-[#a78bfa] shadow-[0_0_15px_rgba(124,58,237,0.15)]">
                  {f.icon}
                </div>
                <h3 className="text-white text-base font-semibold mb-2 tracking-wide">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed max-w-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how" className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 mt-28 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">How SyncStream Works</h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Launch your workspace in under a minute with zero setup overhead.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            {[
              {
                step: '01',
                title: 'Create Account & Lock Down Security',
                desc: 'Register in seconds, pick your custom animal avatar, enable optional TOTP 2FA, and generate local WebCrypto encryption keys automatically.',
              },
              {
                step: '02',
                title: 'Spin Up Rooms & Drop-In Voice Lounges',
                desc: 'Join #General, create Private invite-only rooms, assign moderator roles, or hop into persistent Voice Lounges with one click.',
              },
              {
                step: '03',
                title: 'Chat, Present, Draw & Play Together',
                desc: 'Switch seamlessly between threaded messages, Vanish Mode, P2P WebRTC video calls, Whiteboard diagrams, Polls, and Skribbl.io.',
              },
            ].map((item) => (
              <div key={item.step} className="p-7 rounded-2xl bg-[#0f111a]/75 border border-white/10">
                <div className="text-xs font-mono font-bold text-[#a78bfa] mb-3">STEP {item.step}</div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Indian Currency Pricing Section */}
        <section id="pricing" className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 mt-28 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-4">
              Simple INR Pricing (₹)
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Transparent plans in Indian Rupees
            </h2>
            <p className="text-gray-400 text-sm sm:text-base mb-6">
              Start completely free and upgrade only when your team scales. Prices exclude applicable GST.
            </p>

            <div className="inline-flex items-center gap-2 p-1 rounded-xl bg-[#0f111a] border border-white/10">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${!annualBilling ? 'bg-[#7C3AED] text-white' : 'text-gray-400 hover:text-white'
                  }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${annualBilling ? 'bg-[#7C3AED] text-white' : 'text-gray-400 hover:text-white'
                  }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
            {pricingPlans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-8 flex flex-col justify-between border transition-all ${plan.highlighted
                  ? 'bg-[#151723]/95 border-[#7C3AED] shadow-[0_0_40px_rgba(124,58,237,0.2)]'
                  : 'bg-[#0f111a]/75 border-white/10'
                  }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${plan.highlighted
                        ? 'bg-[#7C3AED]/25 text-[#c4b5fd] border border-[#7C3AED]/40'
                        : 'bg-white/5 text-gray-300 border border-white/10'
                        }`}
                    >
                      {plan.badge}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mb-2">
                    <span className="text-4xl font-extrabold text-white">
                      {annualBilling ? plan.annualPrice : plan.monthlyPrice}
                    </span>
                    <span className="text-sm text-gray-400">{plan.period}</span>
                  </div>
                  {plan.billedNote && (
                    <div className="text-xs text-[#a78bfa] mb-3">{plan.billedNote}</div>
                  )}
                  <p className="text-sm text-gray-400 mb-6">{plan.description}</p>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-gray-200">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={plan.onClick}
                  className={`w-full py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer ${plan.highlighted
                    ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[0_0_20px_rgba(124,58,237,0.35)]'
                    : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                    }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Docs & About Preview Section */}
        <section id="docs" className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 mt-28 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
            <div className="p-8 rounded-2xl bg-[#0f111a]/80 border border-white/10 flex flex-col justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a78bfa] mb-3">
                  <BookOpen className="w-4 h-4" /> Developer &amp; User Docs
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Everything you need to run &amp; extend SyncStream</h3>
                <p className="text-sm text-gray-400 leading-relaxed mb-5">
                  Browse the full documentation for local environment setup, environment variables, REST &amp; STOMP WebSocket APIs, slash commands, and E2EE architecture.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-300">
                  <div className="flex items-center gap-2 bg-[#151723] px-3 py-2.5 rounded-xl border border-white/5">
                    <Terminal className="w-4 h-4 text-[#a78bfa]" /> Docker &amp; Local Setup
                  </div>
                  <div className="flex items-center gap-2 bg-[#151723] px-3 py-2.5 rounded-xl border border-white/5">
                    <Server className="w-4 h-4 text-emerald-400" /> REST &amp; STOMP API Reference
                  </div>
                </div>
              </div>
              <Link
                to="/docs"
                className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] px-5 py-3 rounded-xl w-fit transition-colors"
              >
                Open Full Docs <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="p-8 rounded-2xl bg-[#0f111a]/80 border border-white/10 flex flex-col justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-3">
                  <ShieldCheck className="w-4 h-4" /> About SyncStream
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Open-source real-time collaboration built for privacy</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Created by Ashish Ranjan Singh using Java 21, Spring Boot 3.3, React 19, MongoDB GridFS, Redis Pub/Sub, and WebRTC. Explore our engineering story, security model, and source repository.
                </p>
              </div>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-white/5 hover:bg-white/10 border border-white/10 px-5 py-3 rounded-xl w-fit transition-colors"
              >
                Read About Us <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {showDemoVideo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDemoVideo(false);
          }}
        >
          <div className="relative w-full max-w-5xl rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(124,58,237,0.3)] bg-[#050614] border border-white/10 flex flex-col">
            <button
              type="button"
              onClick={() => setShowDemoVideo(false)}
              aria-label="Close demo video"
              className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
            </button>
            <div className="w-full flex-grow flex items-center justify-center bg-black">
              <video
                src="/syncstream-demo.mp4"
                poster="/syncstream-demo.webp"
                controls
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label="SyncStream Demo Walkthrough"
                className="w-full h-auto max-h-[80vh] object-contain bg-black"
              >
                Your browser does not support embedded demo video playback.
              </video>
            </div>
            <div className="p-4 border-t border-white/10 flex justify-between items-center text-sm bg-[#050614]">
              <div className="text-white font-medium">SyncStream Live Demo Walkthrough</div>
              <div className="text-gray-400">End-to-end workspace, voice lounges, real-time chat &amp; games</div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 bg-[#050614]/80 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <SyncStreamLogo className="w-6 h-6" iconClassName="w-3.5 h-3.5" />
            <span className="text-sm font-semibold text-gray-300">SyncStream</span>
          </div>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-gray-500">
            <a
              onClick={(e) => { e.preventDefault(); addToast("SyncStream Terms of Service: By using our platform, you agree to respect our code of conduct and service quotas.", "info"); }}
              className="hover:text-white transition-colors cursor-pointer"
              href="#terms"
            >
              Terms of Service
            </a>
            <a
              onClick={(e) => { e.preventDefault(); addToast("SyncStream Privacy Policy: We secure your email and profile configurations natively using JWT and encrypted MongoDB clusters.", "info"); }}
              className="hover:text-white transition-colors cursor-pointer"
              href="#privacy"
            >
              Privacy Policy
            </a>
            <a
              onClick={(e) => { e.preventDefault(); addToast("SyncStream Support: For inquiries or support requests, please contact help@syncstream.dev.", "info"); }}
              className="hover:text-white transition-colors cursor-pointer"
              href="#help"
            >
              Help Center
            </a>
          </div>
          <p className="text-xs text-gray-500">© 2026 SyncStream. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
