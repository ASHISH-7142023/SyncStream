package com.syncstream.service;

import com.syncstream.dto.UserPresenceDto;
import com.syncstream.model.PresenceStatus;
import com.syncstream.model.User;
import com.syncstream.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
/**
 * Tracks and broadcasts user online status and custom presence.
 */
public class PresenceService {

    private final String serverId = UUID.randomUUID().toString();
    private static final String PRESENCE_KEY_PREFIX = "syncstream:presence:";
    private static final long TTL_SECONDS = 60; // 60s presence timeout

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Autowired
    private UserRepository userRepository;

    public UserPresenceDto updateUserStatus(String userId, PresenceStatus status) {
        User user = userRepository.findById(userId).orElse(null);
        String username = user != null ? user.getUsername() : "Unknown";
        String avatar = user != null ? user.getAvatar() : null;
        String customStatusText = user != null ? user.getCustomStatusText() : null;
        String statusEmoji = user != null ? user.getStatusEmoji() : null;
        java.util.List<String> badges = user != null ? user.getBadges() : null;

        String key = PRESENCE_KEY_PREFIX + userId;
        UserPresenceDto existingPresence = (UserPresenceDto) redisTemplate.opsForValue().get(key);

        boolean persistedListening = existingPresence != null
                ? existingPresence.isListening()
                : (user != null && Boolean.TRUE.equals(user.getIsListening()));
        String persistedTrackId = existingPresence != null
                ? existingPresence.getSpotifyTrackId()
                : (user != null ? user.getSpotifyTrackId() : null);
        String persistedTrackName = existingPresence != null
                ? existingPresence.getSpotifyTrackName()
                : (user != null ? user.getSpotifyTrackName() : null);
        String persistedArtist = existingPresence != null
                ? existingPresence.getSpotifyArtist()
                : (user != null ? user.getSpotifyArtist() : null);
        String persistedAlbumArt = existingPresence != null
                ? existingPresence.getSpotifyAlbumArt()
                : (user != null ? user.getSpotifyAlbumArt() : null);

        UserPresenceDto presence = UserPresenceDto.builder()
                .userId(userId)
                .username(username)
                .avatar(avatar)
                .serverId(serverId)
                .status(status)
                .customStatusText(customStatusText)
                .statusEmoji(statusEmoji)
                .badges(badges)
                .lastSeen(Instant.now())
                .isListening(persistedListening)
                .spotifyTrackId(persistedTrackId)
                .spotifyTrackName(persistedTrackName)
                .spotifyArtist(persistedArtist)
                .spotifyAlbumArt(persistedAlbumArt)
                .build();

        if (status == PresenceStatus.OFFLINE) {
            redisTemplate.delete(key);
        } else {
            redisTemplate.opsForValue().set(key, presence, TTL_SECONDS, TimeUnit.SECONDS);
        }

        return presence;
    }

    public UserPresenceDto updateSpotifyPresence(String userId, boolean isListening, String trackId, String trackName, String artist, String albumArt) {
        User user = userRepository.findById(userId).orElse(null);
        if (user != null) {
            user.setIsListening(isListening);
            user.setSpotifyTrackId(trackId);
            user.setSpotifyTrackName(trackName);
            user.setSpotifyArtist(artist);
            user.setSpotifyAlbumArt(albumArt);
            userRepository.save(user);
        }

        String key = PRESENCE_KEY_PREFIX + userId;
        UserPresenceDto existingPresence = (UserPresenceDto) redisTemplate.opsForValue().get(key);
        
        if (existingPresence == null) {
            if (user == null) return null;
            
            existingPresence = UserPresenceDto.builder()
                    .userId(userId)
                    .username(user.getUsername())
                    .avatar(user.getAvatar())
                    .serverId(this.serverId)
                    .status(PresenceStatus.ONLINE)
                    .customStatusText(user.getCustomStatusText())
                    .statusEmoji(user.getStatusEmoji())
                    .badges(user.getBadges())
                    .lastSeen(Instant.now())
                    .build();
        }
        
        existingPresence.setListening(isListening);
        existingPresence.setSpotifyTrackId(trackId);
        existingPresence.setSpotifyTrackName(trackName);
        existingPresence.setSpotifyArtist(artist);
        existingPresence.setSpotifyAlbumArt(albumArt);
        
        redisTemplate.opsForValue().set(key, existingPresence, TTL_SECONDS, TimeUnit.SECONDS);
        return existingPresence;
    }

    public UserPresenceDto getUserPresence(String userId) {
        String key = PRESENCE_KEY_PREFIX + userId;
        UserPresenceDto presence = (UserPresenceDto) redisTemplate.opsForValue().get(key);
        if (presence == null) {
            User user = userRepository.findById(userId).orElse(null);
            String username = user != null ? user.getUsername() : "Unknown";
            String avatar = user != null ? user.getAvatar() : null;
            String customStatusText = user != null ? user.getCustomStatusText() : null;
            String statusEmoji = user != null ? user.getStatusEmoji() : null;
            java.util.List<String> badges = user != null ? user.getBadges() : null;
            
            return UserPresenceDto.builder()
                    .userId(userId)
                    .username(username)
                    .avatar(avatar)
                    .serverId(null)
                    .status(PresenceStatus.OFFLINE)
                    .customStatusText(customStatusText)
                    .statusEmoji(statusEmoji)
                    .badges(badges)
                    .isListening(user != null && Boolean.TRUE.equals(user.getIsListening()))
                    .spotifyTrackId(user != null ? user.getSpotifyTrackId() : null)
                    .spotifyTrackName(user != null ? user.getSpotifyTrackName() : null)
                    .spotifyArtist(user != null ? user.getSpotifyArtist() : null)
                    .spotifyAlbumArt(user != null ? user.getSpotifyAlbumArt() : null)
                    .lastSeen(Instant.EPOCH)
                    .build();
        }
        return presence;
    }

    public void heartbeat(String userId) {
        String key = PRESENCE_KEY_PREFIX + userId;
        redisTemplate.expire(key, TTL_SECONDS, TimeUnit.SECONDS);
    }
    
    public String getServerId() {
        return this.serverId;
    }
}

