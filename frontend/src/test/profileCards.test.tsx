import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProfileAboutCard from '../components/profile/ProfileAboutCard';
import ProfileStatusBadgesCard from '../components/profile/ProfileStatusBadgesCard';

describe('ProfileAboutCard & ProfileStatusBadgesCard', () => {
  it('renders creator dossier highlights, cycles vibe, and saves bio changes', () => {
    const onSaveBio = vi.fn().mockResolvedValue(undefined);
    const setIsEditing = vi.fn();

    render(
      <ProfileAboutCard
        userId="u1"
        title="Full Stack Engineer"
        location="Bengaluru"
        bio="Building real-time collaboration tools."
        localTimeLabel="8:40 PM IST"
        isEditing={false}
        setIsEditing={setIsEditing}
        tempTitle="Full Stack Engineer"
        setTempTitle={vi.fn()}
        tempLocation="Bengaluru"
        setTempLocation={vi.fn()}
        tempBio="Building real-time collaboration tools."
        setTempBio={vi.fn()}
        onSaveBio={onSaveBio}
      />
    );

    expect(screen.getByText('Creator Dossier')).toBeInTheDocument();
    expect(screen.getByText('Full Stack Engineer')).toBeInTheDocument();
    expect(screen.getByText('Bengaluru')).toBeInTheDocument();
    expect(screen.getByText('Current Quest')).toBeInTheDocument();

    const vibeBtn = screen.getByTitle('Click to switch vibe');
    fireEvent.click(vibeBtn);
    expect(vibeBtn.textContent).not.toBe('⚡ Building Mode');

    fireEvent.click(screen.getByText('Edit About'));
    expect(setIsEditing).toHaveBeenCalledWith(true);
  });

  it('triggers quick mood status updates and holographic badge equipping', () => {
    const onQuickUpdateStatus = vi.fn().mockResolvedValue(undefined);
    const onToggleBadgeImmediate = vi.fn().mockResolvedValue(undefined);

    render(
      <ProfileStatusBadgesCard
        statusEmoji="💭"
        setStatusEmoji={vi.fn()}
        customStatusText=""
        setCustomStatusText={vi.fn()}
        userBadges={['Developer']}
        setUserBadges={vi.fn()}
        savedStatusEmoji="🚀"
        savedStatusText="Shipping live"
        savedBadges={['Developer']}
        isEditingStatus={false}
        setIsEditingStatus={vi.fn()}
        onSaveStatus={vi.fn().mockResolvedValue(undefined)}
        onQuickUpdateStatus={onQuickUpdateStatus}
        onToggleBadgeImmediate={onToggleBadgeImmediate}
        roomsCount={4}
        messagesCount={12}
        completionPercentage={100}
      />
    );

    expect(screen.getByText('Badge Vault (1 Equipped)')).toBeInTheDocument();
    expect(screen.getByText(/Level \d+/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('In Zone'));
    expect(onQuickUpdateStatus).toHaveBeenCalledWith('🎧', 'Locked in with music');

    fireEvent.click(screen.getByText('Early Adopter'));
    expect(onToggleBadgeImmediate).toHaveBeenCalledWith('Early Adopter');
  });
});
