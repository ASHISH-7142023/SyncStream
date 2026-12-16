import { describe, it, expect } from 'vitest';
import { buildIceServers } from '../utils/webrtcConfig';

describe('buildIceServers', () => {
  it('falls back to Google STUN servers when no TURN or custom STUN is configured', () => {
    const config = buildIceServers({});
    expect(config.iceServers).toEqual([
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ]);
  });

  it('includes custom STUN and TURN relay with credentials when env vars are provided', () => {
    const config = buildIceServers({
      VITE_STUN_URL: 'stun:custom.stun.example:3478',
      VITE_TURN_URL: 'turn:relay.example.com:3478,turns:relay.example.com:5349',
      VITE_TURN_USERNAME: 'syncuser',
      VITE_TURN_CREDENTIAL: 'secret-pass',
    });

    expect(config.iceServers).toEqual([
      { urls: 'stun:custom.stun.example:3478' },
      {
        urls: ['turn:relay.example.com:3478', 'turns:relay.example.com:5349'],
        username: 'syncuser',
        credential: 'secret-pass',
      },
    ]);
  });
});
