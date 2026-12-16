package com.syncstream.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
/**
 * Data Transfer Object for authentication response containing JWT token.
 */
public class AuthResponse {
    private String token;
    private String userId;
    private String username;
    private String gender;
    private String avatar;
    private String bio;
    private String themeColor;
    private Boolean notificationsEnabled;
    private String publicKey;
    private String encryptedPrivateKey;
    private String displayName;
    private Instant createdAt;
    private String title;
    private String location;
    private String statusEmoji;
    private String customStatusText;
    private List<String> badges;

    public AuthResponse(String token, String userId, String username, String gender, String avatar, String bio, String themeColor, Boolean notificationsEnabled, String publicKey, String encryptedPrivateKey) {
        this(token, userId, username, gender, avatar, bio, themeColor, notificationsEnabled, publicKey, encryptedPrivateKey, null, null, null, null, null, null, null);
    }
}

