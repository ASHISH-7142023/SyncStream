import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AvatarCircles } from '../components/ui/avatar-circles';

describe('AvatarCircles', () => {
  const sampleAvatars = [
    {
      imageUrl: 'https://example.com/alice.png',
      profileUrl: 'https://github.com/alice',
      alt: 'Alice Johnson',
    },
    {
      imageUrl: 'https://example.com/bob.png',
      alt: 'Bob Smith',
      fallbackText: 'BS',
    },
  ];

  it('renders avatar images, external links when profileUrl is set, and trailing +N count', () => {
    render(<AvatarCircles numPeople={99} avatarUrls={sampleAvatars} />);

    const aliceImg = screen.getByAltText('Alice Johnson');
    expect(aliceImg).toHaveAttribute('src', 'https://example.com/alice.png');
    expect(aliceImg.closest('a')).toHaveAttribute('href', 'https://github.com/alice');

    const bobImg = screen.getByAltText('Bob Smith');
    expect(bobImg.closest('a')).toBeNull();

    expect(screen.getByText('+99')).toBeInTheDocument();
  });

  it('supports custom countLabel and falls back cleanly when an image fails to load', () => {
    render(
      <AvatarCircles
        numPeople={10000}
        countLabel="10K+"
        avatarUrls={sampleAvatars}
      />
    );

    expect(screen.getByText('10K+')).toBeInTheDocument();

    const bobImg = screen.getByAltText('Bob Smith');
    fireEvent.error(bobImg);

    expect(screen.getByText('BS')).toBeInTheDocument();
  });

  it('renders comic portrait SVG avatars when portrait tokens are supplied', () => {
    render(
      <AvatarCircles
        numPeople={12}
        avatarUrls={[
          { avatar: 'portrait:mint-zen:#34D399', username: 'Sarah Wilson', alt: 'Sarah Wilson' },
          { avatar: 'portrait:turbo-jay:#60A5FA', username: 'David Brown', alt: 'David Brown' },
        ]}
      />
    );

    expect(screen.getByRole('img', { name: 'Mint Zen' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Turbo Jay' })).toBeInTheDocument();
    expect(screen.getByText('+12')).toBeInTheDocument();
  });
});
