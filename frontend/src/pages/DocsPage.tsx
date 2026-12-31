import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Terminal,
  Server,
  Shield,
  Zap,
  Command,
  Search,
  Copy,
  Check,
  ArrowLeft,
  Settings,
} from 'lucide-react';
import SyncStreamLogo from '../components/ui/SyncStreamLogo';

interface DocSection {
  id: string;
  title: string;
  category: string;
}

const DOC_SECTIONS: DocSection[] = [
  { id: 'quickstart', title: 'Quick Start & Local Setup', category: 'Getting Started' },
  { id: 'env-vars', title: 'Environment Variables', category: 'Configuration' },
  { id: 'rest-api', title: 'REST API Reference', category: 'API & WebSockets' },
  { id: 'stomp-ws', title: 'STOMP WebSockets & WebRTC', category: 'API & WebSockets' },
  { id: 'commands', title: 'Slash Commands & Shortcuts', category: 'Workspace Guide' },
  { id: 'security', title: 'E2EE & Security Architecture', category: 'Security' },
];

const CodeBlock: React.FC<{ title: string; code: string }> = ({ title, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0b0e18] my-4">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#151723] border-b border-white/5 text-xs text-gray-300">
        <span className="font-mono font-medium">{title}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 text-xs sm:text-sm font-mono text-slate-200 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

/**
 * Comprehensive developer and user documentation page for SyncStream.
 */
const DocsPage: React.FC = () => {
  const [query, setQuery] = useState('');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter(
      (s) => s.title.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="min-h-screen bg-[#050614] text-[#F3F4F6] flex flex-col font-sans antialiased relative">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#050614]/85 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <SyncStreamLogo className="w-10 h-10" />
              <img src="/name.png" alt="SyncStream" className="h-9 w-40 object-contain shrink-0" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#7C3AED]/15 text-[#c4b5fd] border border-[#7C3AED]/30">
              <BookOpen className="w-3.5 h-3.5" /> Documentation
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-300">
            <Link to="/" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
              <ArrowLeft className="w-4 h-4" /> Home
            </Link>
            <Link to="/about" className="hover:text-white transition-colors">About Us</Link>
            <a
              href="https://github.com/ASHISH-7142023/SyncStream"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition-colors"
            >
              Get Started Free
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-28 space-y-6 bg-[#0f111a]/80 border border-white/10 rounded-2xl p-5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter docs..."
                className="w-full bg-[#151723] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <nav className="space-y-1.5 text-left">
              {filteredSections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <div className="text-[10px] uppercase tracking-wider text-[#a78bfa] font-semibold">
                    {section.category}
                  </div>
                  <div className="font-medium">{section.title}</div>
                </a>
              ))}
              {filteredSections.length === 0 && (
                <p className="text-xs text-gray-500 px-3 py-2">No matching sections found.</p>
              )}
            </nav>
          </div>
        </aside>

        {/* Docs Body */}
        <main className="lg:col-span-9 space-y-12 text-left">
          {/* Intro Hero */}
          <section className="glass-panel rounded-2xl p-8 border border-white/10 bg-[#0f111a]/80">
            <h1 className="text-3xl sm:text-5xl font-bold text-white mb-4">
              SyncStream <span className="text-gradient">Documentation</span>
            </h1>
            <p className="text-base sm:text-lg text-gray-300 leading-relaxed max-w-3xl">
              Complete setup guide, environment reference, REST &amp; STOMP WebSocket API catalog,
              slash commands, and End-to-End Encryption specifications for running and integrating SyncStream.
            </p>
          </section>

          {/* 1. Quick Start */}
          <section id="quickstart" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Terminal className="w-6 h-6 text-[#a78bfa]" />
              <h2 className="text-2xl font-bold text-white">Quick Start &amp; Local Setup</h2>
            </div>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Prerequisites: <strong>Java 21</strong>, <strong>Maven 3.9+</strong>, <strong>Node.js 20+</strong>,{' '}
              <strong>MongoDB</strong> (<code className="text-[#c4b5fd]">27017</code>), and <strong>Redis</strong>{' '}
              (<code className="text-[#c4b5fd]">6379</code>) — or run all services together with Docker Compose.
            </p>
            <CodeBlock
              title="Run Backend + Frontend Locally"
              code={`# 1. Start MongoDB (27017) and Redis (6379), or run full stack via Docker:
docker compose up --build

# 2. Or start Spring Boot backend manually (port 8080):
cd backend
mvn spring-boot:run

# 3. Start React + Vite frontend dev server (port 5173):
cd frontend
npm install && npm run dev`}
            />
          </section>

          {/* 2. Environment Variables */}
          <section id="env-vars" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Settings className="w-6 h-6 text-emerald-400" />
              <h2 className="text-2xl font-bold text-white">Environment Variables</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 space-y-2.5">
                <h3 className="text-base font-semibold text-white">Backend (Spring Boot)</h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-gray-300 font-mono">
                  <li>PORT=8080</li>
                  <li>SPRING_DATA_MONGODB_URI=mongodb://localhost:27017/syncstream</li>
                  <li>SPRING_DATA_REDIS_HOST=localhost</li>
                  <li>SPRING_DATA_REDIS_PORT=6379</li>
                  <li>SPRING_DATA_REDIS_PASSWORD=</li>
                  <li>JWT_SECRET=&lt;256-bit-secret&gt;</li>
                  <li>JWT_EXPIRATION=86400000</li>
                  <li>FRONTEND_URL=http://localhost:5173</li>
                  <li>RATE_LIMIT_ENABLED=true</li>
                  <li>GIPHY_API_KEY / VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY</li>
                </ul>
              </div>
              <div className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 space-y-2.5">
                <h3 className="text-base font-semibold text-white">Frontend (Vite + WebRTC)</h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-gray-300 font-mono">
                  <li>VITE_API_BASE_URL=http://localhost:8080</li>
                  <li>VITE_WS_URL=ws://localhost:8080/ws</li>
                  <li>VITE_STUN_URL=stun:stun.l.google.com:19302</li>
                  <li>VITE_TURN_URL=turn:your-turn-server:3478</li>
                  <li>VITE_TURN_USERNAME=&lt;turn-user&gt;</li>
                  <li>VITE_TURN_CREDENTIAL=&lt;turn-password&gt;</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 3. REST API Reference */}
          <section id="rest-api" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Server className="w-6 h-6 text-sky-400" />
              <h2 className="text-2xl font-bold text-white">REST API Reference</h2>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0f111a]/80">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-[#151723] text-gray-300">
                    <th className="py-3 px-4 font-semibold">Domain</th>
                    <th className="py-3 px-4 font-semibold">Key Endpoints</th>
                    <th className="py-3 px-4 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Auth &amp; 2FA</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/auth/register, /login, /2fa/*, /forgot-password, /reset-password</td>
                    <td className="py-3 px-4">JWT login/signup, RFC 6238 TOTP setup/verification, and 6-digit password reset.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Rooms &amp; RBAC</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/rooms, /join, /members, /roles</td>
                    <td className="py-3 px-4">Public/Private room CRUD, invite code joining, slow mode, mute/ban, and custom roles.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Messages &amp; Polls</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/rooms/{'{id}'}/messages, /search, /api/messages/{'{id}'}/react</td>
                    <td className="py-3 px-4">Paginated history, full-text search, emoji reactions, bookmarks, threads, and polls.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Voice &amp; Canvas</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/voice-lounges/*, /api/whiteboard/{'{roomId}'}</td>
                    <td className="py-3 px-4">Drop-in Voice Lounge state sync and persistent room Whiteboard stroke snapshots.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Files &amp; Hooks</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/files/upload, /api/files/{'{id}'}, /api/rooms/{'{id}'}/webhooks</td>
                    <td className="py-3 px-4">Authenticated 25 MB MongoDB GridFS uploads/downloads and room webhook integrations.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-white">Activity &amp; Health</td>
                    <td className="py-3 px-4 font-mono text-[#c4b5fd]">/api/activity, /api/push/*, /api/health</td>
                    <td className="py-3 px-4">Live user activity feed, VAPID Web Push subscriptions, and health probes.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. STOMP WebSockets & WebRTC */}
          <section id="stomp-ws" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Zap className="w-6 h-6 text-amber-400" />
              <h2 className="text-2xl font-bold text-white">STOMP WebSockets &amp; WebRTC Signaling</h2>
            </div>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Clients connect over STOMP at <code className="text-[#c4b5fd]">/ws</code> using a Bearer JWT header.
              All room broadcasts propagate through Redis Pub/Sub so horizontal Spring Boot instances remain synchronized.
            </p>
            <CodeBlock
              title="Primary STOMP Destinations"
              code={`Subscribe / Publish Destinations:
  SEND      /app/rooms/{roomId}/message       -> Send chat, E2EE, vanish, poll, or game move
  SUBSCRIBE /topic/rooms/{roomId}             -> Live message, reaction, pin & delete stream
  SUBSCRIBE /topic/presence                   -> Online / Away / DND presence status updates
  SUBSCRIBE /topic/voice-lounge               -> Voice Lounge join, leave, mute & speaking events
  SEND/SUB  /app|topic/whiteboard/{roomId}    -> Real-time collaborative canvas strokes
  SIGNAL    /app/webrtc/signal                -> P2P WebRTC SDP offers, answers & ICE candidates`}
            />
          </section>

          {/* 5. Slash Commands & Shortcuts */}
          <section id="commands" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Command className="w-6 h-6 text-sky-400" />
              <h2 className="text-2xl font-bold text-white">Slash Commands &amp; Shortcuts</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 space-y-2">
                <h3 className="text-base font-semibold text-white">Room Slash Commands</h3>
                <ul className="space-y-1.5 text-sm text-gray-300">
                  <li><code className="text-[#c4b5fd]">/poll &quot;Question?&quot; Opt1, Opt2</code> — Launch a live interactive poll</li>
                  <li><code className="text-[#c4b5fd]">/skribbl</code> — Embed &amp; share a Skribbl.io Draw &amp; Guess room</li>
                  <li><code className="text-[#c4b5fd]">/tictactoe</code> — Start interactive Tic-Tac-Toe (PvP or SyncBot)</li>
                  <li><code className="text-[#c4b5fd]">/gif &lt;query&gt;</code> — Search &amp; send animated GIFs</li>
                  <li><code className="text-[#c4b5fd]">/addemoji</code> &amp; <code className="text-[#c4b5fd]">/shrug</code> — Custom emojis &amp; quick expressions</li>
                </ul>
              </div>
              <div className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 space-y-2">
                <h3 className="text-base font-semibold text-white">Keyboard Shortcuts &amp; Modes</h3>
                <ul className="space-y-1.5 text-sm text-gray-300">
                  <li><kbd className="px-2 py-0.5 rounded bg-white/10 text-xs">Ctrl / Cmd + K</kbd> — Open Global Search across rooms &amp; messages</li>
                  <li><kbd className="px-2 py-0.5 rounded bg-white/10 text-xs">@</kbd> — Autocomplete room member mentions</li>
                  <li><kbd className="px-2 py-0.5 rounded bg-white/10 text-xs">Enter</kbd> / <kbd className="px-2 py-0.5 rounded bg-white/10 text-xs">Shift + Enter</kbd> — Send or insert newline</li>
                  <li><strong>Vanish Fire Toggle</strong> — Send self-destructing messages with 10s server TTL</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 6. Security */}
          <section id="security" className="scroll-mt-28 space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-6 h-6 text-emerald-400" />
              <h2 className="text-2xl font-bold text-white">E2EE &amp; Security Architecture</h2>
            </div>
            <div className="p-6 rounded-2xl bg-[#0f111a]/80 border border-white/10 space-y-3 text-sm sm:text-base text-gray-300 leading-relaxed">
              <p>
                <strong>Client-Side Encryption:</strong> Direct Messages use browser WebCrypto{' '}
                <code className="text-[#c4b5fd]">AES-256-GCM</code> key derivation and local encryption before payloads leave the client.
              </p>
              <p>
                <strong>Authorization &amp; Hardening:</strong> Room membership, custom RBAC roles, private invite verification,
                STOMP subscription guards, and GridFS media streaming (<code className="text-[#c4b5fd]">X-Content-Type-Options: nosniff</code> + forced download for executable/markup formats)
                are enforced server-side across every endpoint.
              </p>
            </div>
          </section>
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-xs text-gray-500 bg-[#050614]">
        © 2026 SyncStream. MIT Licensed Open-Source Collaboration Platform.
      </footer>
    </div>
  );
};

export default DocsPage;
