import React from 'react';
import { motion } from 'framer-motion';
import {
  Server,
  Users,
  ArrowRight,
  Lock,
  Database,
  Mic,
  Palette,
  ShieldCheck,
  Code2,
  Globe,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';
import CursorGrid from '../components/ui/CursorGrid';
import SiteFooter from '../components/ui/SiteFooter';

const architecturePillars = [
  {
    icon: <Lock className="w-6 h-6 text-emerald-400" />,
    title: 'End-to-End Encryption (E2EE)',
    description:
      'Direct Messages and encrypted attachments are sealed locally in the browser using WebCrypto AES-256-GCM so servers route ciphertext without holding plaintext keys.',
  },
  {
    icon: <Users className="w-6 h-6 text-purple-400" />,
    title: 'Drop-In Voice & P2P WebRTC',
    description:
      'Persistent Discord-style Voice Lounges and peer-to-peer WebRTC video calls with STUN/TURN relays deliver low-latency audio, video, and screen sharing.',
  },
  {
    icon: <Server className="w-6 h-6 text-rose-400" />,
    title: 'Redis Pub/Sub Engine',
    description:
      'STOMP WebSocket events, presence states, and room broadcasts sync seamlessly across backend instances via Redis Pub/Sub without single-node bottlenecks.',
  },
  {
    icon: <Database className="w-6 h-6 text-blue-400" />,
    title: 'MongoDB GridFS Pipeline',
    description:
      'Files up to 25 MB stream cleanly into MongoDB GridFS with strict ObjectId ownership checks, MIME validation, and hardened download headers.',
  },
];

const techStack = [
  { label: 'Frontend', value: 'React 19, TypeScript, Tailwind CSS v4, Vite' },
  { label: 'Backend', value: 'Java 21, Spring Boot 3.3, Spring Security JWT' },
  { label: 'Real-Time', value: 'STOMP WebSockets, WebRTC, Redis Pub/Sub' },
  { label: 'Storage & Media', value: 'MongoDB 6+, GridFS, WebCrypto AES-256-GCM' },
];

/**
 * About Us page detailing SyncStream's mission, creator, architecture, and open-source values.
 */
const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#050614] text-white selection:bg-[#7C3AED]/30 relative isolate overflow-x-clip flex flex-col">
      {/* Full-page interactive CursorGrid background */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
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

      {/* Header */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between border-b border-white/5">
        <Link to="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <SyncStreamLogo className="w-9 h-9" />
          <img src="/name.png" alt="SyncStream" className="h-9 w-40 object-contain shrink-0" />
        </Link>
        <div className="flex items-center gap-6 text-base font-medium">
          <Link to="/" className="text-gray-200 hover:text-white transition-colors">Home</Link>
          <Link to="/docs" className="text-gray-200 hover:text-white transition-colors">Docs</Link>
          <a
            href="https://github.com/ASHISH-7142023/SyncStream"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-200 hover:text-white transition-colors"
          >
            GitHub
          </a>
          <Link to="/login" className="hidden sm:inline-block text-gray-200 hover:text-white transition-colors">
            Login
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white rounded-lg transition-colors shadow-[0_0_15px_rgba(124,58,237,0.35)]"
          >
            Get Started Free
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-6 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#7C3AED]/10 border border-[#7C3AED]/25 text-[#c4b5fd] text-sm font-semibold uppercase tracking-widest mb-6"
          >
            <Globe className="w-4 h-4" />
            About SyncStream
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 text-white leading-tight"
          >
            Built for teams who demand{' '}
            <span className="text-gradient">speed, privacy &amp; playfulness.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16, ease: 'easeOut' }}
            className="text-lg sm:text-xl text-[#cbd5e1] mb-10 leading-relaxed"
          >
            SyncStream started as a mission to bring Discord-grade drop-in Voice Lounges, real-time room chat,
            P2P WebRTC video calls, interactive whiteboards, and mini-games together inside one privacy-first open-source workspace.
          </motion.p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="px-7 py-3.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-base rounded-xl font-semibold transition-all shadow-[0_0_25px_rgba(124,58,237,0.35)] inline-flex items-center gap-2"
            >
              Start Collaborating <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/docs"
              className="px-7 py-3.5 border border-white/10 hover:bg-white/5 text-white text-base rounded-xl font-semibold transition-colors"
            >
              Read Technical Docs
            </Link>
          </div>
        </div>

        {/* Metrics Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-16">
          {[
            { icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />, label: 'DM Privacy', value: 'AES-256-GCM E2EE' },
            { icon: <Mic className="w-6 h-6 text-purple-400" />, label: 'Audio Lounges', value: 'Persistent Drop-In' },
            { icon: <Palette className="w-6 h-6 text-sky-400" />, label: 'Live Collab', value: 'Whiteboard & Skribbl' },
            { icon: <Code2 className="w-6 h-6 text-amber-400" />, label: 'License', value: 'MIT Open Source' },
          ].map((stat) => (
            <div key={stat.label} className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 text-left">
              <div className="mb-3">{stat.icon}</div>
              <div className="text-2xl font-bold text-white">{stat.value}</div>
              <div className="text-sm text-gray-300 mt-1">{stat.label}</div>
            </div>
          ))}
        </section>

        {/* Architecture Pillars */}
        <section className="mt-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-white">Engineering Philosophy</h2>
            <p className="text-base sm:text-lg text-gray-300 mt-2">
              Every component of SyncStream is built around real-time responsiveness and verifiable security.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {architecturePillars.map((pillar, idx) => (
              <div
                key={idx}
                className="p-8 rounded-2xl bg-[#0f111a]/80 border border-white/10 hover:border-[#7C3AED]/40 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-5">
                  {pillar.icon}
                </div>
                <h3 className="text-2xl font-bold text-white mb-2.5">{pillar.title}</h3>
                <p className="text-base text-[#cbd5e1] leading-relaxed">{pillar.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Creator & Tech Stack */}
        <section className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-8 rounded-2xl bg-[#0f111a]/80 border border-white/10 text-left space-y-4">
            <h2 className="text-2xl font-bold text-white">Creator &amp; Community</h2>
            <p className="text-base text-gray-200 leading-relaxed">
              SyncStream is engineered and maintained by <strong>Ashish Ranjan Singh</strong> in India as a full-stack
              production blueprint for distributed real-time workspaces. Contributions, issues, and feature pull requests are always welcome on GitHub.
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-base">
              <a
                href="https://github.com/ASHISH-7142023/SyncStream"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors"
              >
                View Repository →
              </a>
              <a
                href="mailto:help@syncstream.dev"
                className="px-4 py-2.5 rounded-lg bg-[#7C3AED]/15 hover:bg-[#7C3AED]/25 border border-[#7C3AED]/30 text-[#c4b5fd] transition-colors"
              >
                help@syncstream.dev
              </a>
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-[#0f111a]/80 border border-white/10 text-left space-y-4">
            <h2 className="text-2xl font-bold text-white">Technology Stack</h2>
            <div className="space-y-3">
              {techStack.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-2.5 border-b border-white/5 last:border-none"
                >
                  <span className="text-sm uppercase tracking-wider font-semibold text-[#a78bfa]">{item.label}</span>
                  <span className="text-base text-gray-200">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default AboutPage;
