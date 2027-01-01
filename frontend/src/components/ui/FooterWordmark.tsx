import React from 'react';

interface FooterWordmarkProps {
  className?: string;
}

/**
 * Oversized decorative "SyncStream" footer wordmark styled with the platform's
 * purple-to-cyan brand gradient fading smoothly into the #050614 page surface.
 */
const FooterWordmark: React.FC<FooterWordmarkProps> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden select-none pointer-events-none flex justify-center pt-4 sm:pt-6 pb-4 sm:pb-6 ${className}`.trim()}
    >
      <div
        className="absolute inset-x-0 top-0 bottom-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 70% at 50% 65%, rgba(124, 58, 237, 0.14), transparent 72%)',
        }}
      />
      <div
        className="relative w-full max-w-[1440px] px-4 text-center font-extrabold tracking-[-0.04em] leading-[0.98] whitespace-nowrap text-[clamp(3.15rem,12.2vw,11.25rem)]"
        style={{
          maskImage: 'linear-gradient(to bottom, #000 45%, rgba(0, 0, 0, 0.6) 78%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 45%, rgba(0, 0, 0, 0.6) 78%, transparent 100%)',
        }}
      >
        <span className="bg-gradient-to-b from-white/30 via-slate-300/18 to-white/5 bg-clip-text text-transparent">
          Sync
        </span>
        <span className="bg-gradient-to-r from-[#8B5CF6]/55 via-[#7C3AED]/50 to-[#38BDF8]/45 bg-clip-text text-transparent">
          Stream
        </span>
      </div>
    </div>
  );
};

export default FooterWordmark;
