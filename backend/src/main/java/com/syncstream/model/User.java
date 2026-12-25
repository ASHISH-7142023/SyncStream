package com.syncstream.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.Instant;
import java.util.Collection;
import java.util.Collections;

@Document(collection = "users")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * Domain model representing a registered user in SyncStream.
 */
public class User implements UserDetails {

    @Id
    private String id;

    @Indexed(unique = true)
    private String username;

    @Indexed(unique = true, sparse = true)
    private String email;

    private String displayName;

    private String password;

    private Instant createdAt;

    private String gender;

    private String avatar;

    private String themeColor;

    private Boolean notificationsEnabled;

    @Builder.Default
    private Boolean twoFactorEnabled = false;

    private String twoFactorSecret;

    private String resetTokenHash;

    private Instant resetTokenExpiresAt;

    private PresenceStatus statusPreference;

    private String customStatusText;

    private String bio;

    private String title;

    private String location;

    private String statusEmoji;

    @Builder.Default
    private Boolean isListening = false;

    private String spotifyTrackId;

    private String spotifyTrackName;

    private String spotifyArtist;

    private String spotifyAlbumArt;

    private String publicKey;
    
    private String encryptedPrivateKey;

    private java.util.List<String> badges;

    @Builder.Default
    private java.util.Set<String> bookmarkedMessageIds = new java.util.HashSet<>();

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}

