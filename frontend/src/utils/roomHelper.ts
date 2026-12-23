import api from '../services/api';

export interface RoomSummary {
  id: string;
  name: string;
  description?: string;
  members?: string[];
  createdAt?: string;
  isDirectMessage?: boolean;
  isPrivate?: boolean;
  isVoiceChannel?: boolean;
  otherUsername?: string;
  otherUserAvatar?: string;
}

export function isUserRoomMember(room: RoomSummary, userId?: string): boolean {
  if (!userId || !Array.isArray(room.members)) return false;
  return room.members.includes(userId);
}

/**
 * Joins a public room if the user is not yet a member, refreshes room state, and navigates to it.
 */
export async function openRoomWithAutoJoin(
  room: RoomSummary,
  userId: string | undefined,
  fetchRooms: (() => Promise<void>) | undefined,
  navigate: (path: string) => void
): Promise<void> {
  try {
    if (!room.isDirectMessage && !isUserRoomMember(room, userId)) {
      await api.post(`/api/rooms/${room.id}/join`);
      if (fetchRooms) {
        await fetchRooms();
      }
    }
  } catch (err) {
    console.error('Failed to auto-join room before navigating', err);
  }
  navigate(`/rooms/${room.id}`);
}

export function getRoomMemberCount(room: RoomSummary): number {
  return Array.isArray(room.members) ? room.members.length : 0;
}

export function getRoomOnlineCount(
  room: RoomSummary,
  presenceUsers: Record<string, { status?: string }>
): number {
  if (!Array.isArray(room.members)) return 0;
  return room.members.filter((memberId) => presenceUsers[memberId]?.status === 'ONLINE').length;
}

export function formatRoomCreatedRelative(createdAt?: string): string {
  if (!createdAt) return 'Active';
  const parsed = Date.parse(createdAt);
  if (Number.isNaN(parsed)) return 'Active';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
