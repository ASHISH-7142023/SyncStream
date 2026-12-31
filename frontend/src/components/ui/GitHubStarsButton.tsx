import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

export interface GitHubStarsButtonProps {
  repo?: string;
  className?: string;
}

/**
 * Interactive GitHub Stars pill linking to the SyncStream repository and fetching
 * the live stargazer count cleanly with graceful fallback.
 */
const GitHubStarsButton: React.FC<GitHubStarsButtonProps> = ({
  repo = 'ASHISH-7142023/SyncStream',
  className = '',
}) => {
  const [stars, setStars] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`https://api.github.com/repos/${repo}`, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setStars(data.stargazers_count);
        }
      })
      .catch(() => {
        // Offline or GitHub API rate-limit: fall back cleanly without noisy logs.
      });

    return () => controller.abort();
  }, [repo]);

  return (
    <a
      href={`https://github.com/${repo}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Star ${repo} on GitHub`}
      className={`group relative inline-flex items-center gap-2 overflow-hidden rounded-lg border border-white/15 bg-[#0f111a]/90 px-3.5 py-2 text-sm font-medium text-gray-200 transition-all hover:border-[#7C3AED]/60 hover:bg-[#151723] hover:text-white hover:shadow-[0_0_20px_rgba(124,58,237,0.28)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4 text-white shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        />
      </svg>
      <span>Star on GitHub</span>
      <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-300">
        <Star className="h-3 w-3 fill-amber-400 text-amber-400 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12" />
        <span>{stars !== null ? stars.toLocaleString() : '✨'}</span>
      </span>
    </a>
  );
};

export default GitHubStarsButton;
