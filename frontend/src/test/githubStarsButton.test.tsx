import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import GitHubStarsButton from '../components/ui/GitHubStarsButton';

describe('GitHubStarsButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders link to repository and displays live stargazer count when GitHub responds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ stargazers_count: 128 }),
      })
    );

    render(<GitHubStarsButton repo="ASHISH-7142023/SyncStream" />);

    const link = screen.getByRole('link', { name: /star ashish-7142023\/syncstream on github/i });
    expect(link).toHaveAttribute('href', 'https://github.com/ASHISH-7142023/SyncStream');
    await waitFor(() => {
      expect(screen.getByText('128')).toBeInTheDocument();
    });
  });

  it('falls back cleanly when GitHub API request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    render(<GitHubStarsButton repo="ASHISH-7142023/SyncStream" />);

    await waitFor(() => {
      expect(screen.getByText('✨')).toBeInTheDocument();
    });
  });
});
