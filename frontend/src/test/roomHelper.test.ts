import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from '../services/api';
import {
  formatRoomCreatedRelative,
  getRoomMemberCount,
  getRoomOnlineCount,
  isUserRoomMember,
  openRoomWithAutoJoin,
} from '../utils/roomHelper';

describe('roomHelper', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('computes real member and online counts from room membership & presence', () => {
    const room = { id: 'r1', name: 'general', members: ['u1', 'u2', 'u3'] };
    const presence = {
      u1: { status: 'ONLINE' },
      u2: { status: 'AWAY' },
      u3: { status: 'ONLINE' },
    };

    expect(getRoomMemberCount(room)).toBe(3);
    expect(getRoomOnlineCount(room, presence)).toBe(2);
    expect(isUserRoomMember(room, 'u2')).toBe(true);
    expect(isUserRoomMember(room, 'u9')).toBe(false);
  });

  it('formats room createdAt timestamps safely', () => {
    expect(formatRoomCreatedRelative(undefined)).toBe('Active');
    expect(formatRoomCreatedRelative('not-a-date')).toBe('Active');
    expect(formatRoomCreatedRelative(new Date(Date.now() - 120_000).toISOString())).toBe('2m ago');
  });

  it('auto-joins public room before navigating when user is not yet a member', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ data: {} } as any);
    const fetchRooms = vi.fn().mockResolvedValue(undefined);
    const navigate = vi.fn();

    await openRoomWithAutoJoin({ id: 'r-new', name: 'design', members: ['owner-1'] }, 'u-1', fetchRooms, navigate);

    expect(postSpy).toHaveBeenCalledWith('/api/rooms/r-new/join');
    expect(fetchRooms).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/rooms/r-new');
  });
});
