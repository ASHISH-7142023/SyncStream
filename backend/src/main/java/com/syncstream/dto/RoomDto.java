package com.syncstream.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * Room details projected for client consumption, omitting internal IDs where appropriate.
 */
public class RoomDto {
    private String id;
    private String name;
    private String description;
    @JsonProperty("isDirectMessage")
    private boolean isDirectMessage;
    @JsonProperty("isVoiceChannel")
    private boolean isVoiceChannel;
    @JsonProperty("isPrivate")
    private boolean isPrivate;
    private String inviteCode;
    private boolean onlyAdminsPost;
    private int slowModeSeconds;
    private String ownerId;
    private Set<String> members;
    private Set<String> admins;
    private Set<String> bannedUsers;
    private Set<String> mutedUsers;
    private Instant createdAt;
    
    private Map<String, String> userRoles;
    private Map<String, String> memberRoles;
    private List<com.syncstream.model.CustomRole> customRoles;
    
    private String otherUsername;
    private String otherUserAvatar;
    private String otherUserPublicKey;
}

