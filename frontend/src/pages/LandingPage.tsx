import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import AppPreviewMockup from '../components/ui/AppPreviewMockup';
import CursorGrid from '../components/ui/CursorGrid';
import { AvatarCircles } from '../components/ui/avatar-circles';
import { useToast } from '../context/ToastContext';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [showDemoVideo, setShowDemoVideo] = useState(false);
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
      title: 'Real-time Messaging',
      desc: 'Instant message delivery with WebSocket technology',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
      )
    },
    {
      title: 'Room-based Chat',
      desc: 'Organize conversations in dedicated rooms and channels',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
      )
    },
    {
      title: 'Online Presence',
      desc: "See who's online and active in real-time",
      icon: (
        <div className="relative w-6 h-6 flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
          <span className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-[#09090B]"></span>
        </div>
      )
    },
    {
      title: 'Typing Indicators',
      desc: 'Know when someone is typing a message',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
      )
    },
    {
      title: 'Secure & Private',
      desc: 'End-to-end security with JWT authentication',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
      )
    },
    {
      title: 'Scalable Architecture',
      desc: 'Built to handle millions of concurrent users',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
      )
    }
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
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
              <SyncStreamLogo className="w-9 h-9" />
              <img src="/name.png" alt="SyncStream" className="h-8 w-36 object-contain shrink-0" />
            </div>
            
            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#features">Features</a>
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#how">How It Works</a>
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#pricing">Pricing</a>
              <Link to="/about" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">About Us</Link>
              <a className="text-sm font-medium text-gray-300 hover:text-white transition-colors" href="#docs">Docs</a>
            </nav>

            {/* Header action buttons */}
            <div className="hidden md:flex items-center gap-4">
              <Link to="/login" className="text-sm font-medium text-gray-300 hover:text-white px-4 py-2 rounded-lg border border-white/10 hover:border-white/20 transition-all">Login</Link>
              <Link to="/register" className="text-sm font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] px-5 py-2.5 rounded-lg transition-all shadow-[0_0_15px_rgba(124,58,237,0.5)]">Get Started Free</Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main hero space */}
      <main className="flex-grow relative z-10">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-20 text-left">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            
            {/* Hero Left content block */}
            <div className="flex flex-col gap-8 max-w-2xl lg:col-span-5 lg:-translate-x-1 xl:-translate-x-3">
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
            <div className="relative w-full max-w-[1120px] xl:max-w-none lg:col-span-7 lg:ml-auto lg:translate-x-2 xl:translate-x-5">
              
              {/* Glowing Orbit Rings (Connecting floating badges) */}
              <div className="absolute inset-0 pointer-events-none overflow-visible -z-10">
                <svg className="w-full h-full overflow-visible opacity-50 animate-[spin_120s_linear_infinite]" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* Outer Orbit connecting the badges */}
                  <ellipse 
                    cx="50" 
                    cy="50" 
                    rx="57" 
                    ry="54" 
                    fill="none" 
                    stroke="#8b5cf6" 
                    strokeWidth="0.3" 
                    strokeDasharray="1.5 1.5"
                    className="opacity-75"
                  />
                  {/* Inner Orbit for depth */}
                  <ellipse 
                    cx="50" 
                    cy="50" 
                    rx="48" 
                    ry="45" 
                    fill="none" 
                    stroke="#10b981" 
                    strokeWidth="0.2" 
                    strokeDasharray="3 2"
                    className="opacity-50"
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
        <div id="features" className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="glass-panel p-7 rounded-2xl flex flex-col items-center text-center hover:bg-white/5 transition-all duration-300 hover:translate-y-[-4px] group border border-white/5 bg-[#0f111a]/60">
                <div className="w-14 h-14 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform text-[#a78bfa] shadow-[0_0_15px_rgba(124,58,237,0.15)]">
                  {f.icon}
                </div>
                <h3 className="text-white text-base font-semibold mb-2 tracking-wide">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed max-w-xs">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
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
