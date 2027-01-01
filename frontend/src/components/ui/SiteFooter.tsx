import React from 'react';
import { Link } from 'react-router-dom';
import SyncStreamLogo from './SyncStreamLogo';
import FooterWordmark from './FooterWordmark';
import { useToast } from '../../context/ToastContext';

interface SiteFooterProps {
  subtitle?: string;
}

/**
 * Shared public-page footer pairing balanced navigation and copyright metadata
 * cleanly above the oversized SyncStream brand wordmark.
 */
const SiteFooter: React.FC<SiteFooterProps> = ({
  subtitle = 'Real-time rooms, drop-in Voice Lounges & E2EE collaboration.',
}) => {
  const { addToast } = useToast();

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#050614]/90 backdrop-blur-sm mt-20 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-8 pt-10 pb-2">
        {/* Top Brand + Balanced Nav Links Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 text-left">
            <Link to="/" className="flex items-center gap-2.5 w-fit hover:opacity-90 transition-opacity">
              <SyncStreamLogo className="w-8 h-8" />
              <img src="/name.png" alt="SyncStream" className="h-8 w-36 object-contain shrink-0" />
            </Link>
            <span className="hidden sm:inline text-white/15">|</span>
            <p className="text-sm text-gray-400">{subtitle}</p>
          </div>

          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-gray-300">
            <Link to="/#features" className="hover:text-white transition-colors">
              Features
            </Link>
            <Link to="/docs" className="hover:text-white transition-colors">
              Docs
            </Link>
            <Link to="/about" className="hover:text-white transition-colors">
              About Us
            </Link>
            <a
              href="https://github.com/ASHISH-7142023/SyncStream"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a
              href="#terms"
              onClick={(e) => {
                e.preventDefault();
                addToast(
                  'SyncStream Terms of Service: By using our platform, you agree to respect our code of conduct and service quotas.',
                  'info'
                );
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Terms
            </a>
            <a
              href="#privacy"
              onClick={(e) => {
                e.preventDefault();
                addToast(
                  'SyncStream Privacy Policy: We secure your email and profile configurations natively using JWT and encrypted MongoDB clusters.',
                  'info'
                );
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy
            </a>
            <a
              href="#help"
              onClick={(e) => {
                e.preventDefault();
                addToast(
                  'SyncStream Support: For inquiries or support requests, please contact help@syncstream.dev.',
                  'info'
                );
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Help Center
            </a>
          </nav>
        </div>

        {/* Legal & Attribution Sub-Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-5 text-xs sm:text-sm text-gray-400">
          <p>© 2027 SyncStream. All rights reserved.</p>
          <p className="text-gray-500">MIT Open Source • Built with Java, React, WebRTC &amp; Redis</p>
        </div>
      </div>

      {/* Oversized Brand Backdrop Wordmark */}
      <FooterWordmark />
    </footer>
  );
};

export default SiteFooter;
