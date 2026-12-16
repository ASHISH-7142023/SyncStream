package com.syncstream.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Represents a live participant currently connected to a persistent drop-in Voice Lounge.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoiceParticipantDto {
    private String roomId;
    private String userId;
    private String username;
    private String avatar;
    private boolean muted;
    private boolean deafened;
    private boolean speaking;
    private boolean pttActive;
    private Instant joinedAt;
}
