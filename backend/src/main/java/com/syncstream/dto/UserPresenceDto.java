package com.syncstream.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.syncstream.model.PresenceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * Represents the online status and custom presence text of a user.
 */
public class UserPresenceDto implements Serializable {
    private static final long serialVersionUID = 1L;
    
    private String userId;
    private String username;
    private String avatar;
    private String serverId;
    private PresenceStatus status;
    private String customStatusText;
    private String statusEmoji;
    private java.util.List<String> badges;
    private Instant lastSeen;

    // Spotify Rich Presence
    @JsonProperty("isListening")
    private boolean isListening;
    private String spotifyTrackId;
    private String spotifyTrackName;
    private String spotifyArtist;
    private String spotifyAlbumArt;
}

