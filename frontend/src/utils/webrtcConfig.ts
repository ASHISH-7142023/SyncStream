export interface WebRTCEnvConfig {
  VITE_STUN_URL?: string;
  VITE_TURN_URL?: string;
  VITE_TURN_USERNAME?: string;
  VITE_TURN_CREDENTIAL?: string;
}

const DEFAULT_STUN_URLS = ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'];

/**
 * Builds RTCConfiguration ICE servers from environment variables with STUN defaults
 * and optional TURN relay credentials for strict NAT environments.
 */
export function buildIceServers(env: WebRTCEnvConfig = import.meta.env as WebRTCEnvConfig): RTCConfiguration {
  const stunUrls = env.VITE_STUN_URL
    ? env.VITE_STUN_URL.split(',').map((u) => u.trim()).filter(Boolean)
    : DEFAULT_STUN_URLS;

  const iceServers: RTCIceServer[] = stunUrls.map((url) => ({ urls: url }));

  const turnUrlRaw = env.VITE_TURN_URL?.trim();
  if (turnUrlRaw) {
    const turnUrls = turnUrlRaw.split(',').map((u) => u.trim()).filter(Boolean);
    if (turnUrls.length > 0) {
      const turnEntry: RTCIceServer = { urls: turnUrls.length === 1 ? turnUrls[0] : turnUrls };
      if (env.VITE_TURN_USERNAME) turnEntry.username = env.VITE_TURN_USERNAME;
      if (env.VITE_TURN_CREDENTIAL) turnEntry.credential = env.VITE_TURN_CREDENTIAL;
      iceServers.push(turnEntry);
    }
  }

  return { iceServers };
}
