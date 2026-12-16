package com.syncstream.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Broadcast payload containing the live participant roster for a Voice Lounge.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoiceLoungeEventDto {
    private String roomId;
    private List<VoiceParticipantDto> participants;
}
