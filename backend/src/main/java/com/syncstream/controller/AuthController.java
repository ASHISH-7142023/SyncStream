package com.syncstream.controller;

import com.syncstream.dto.AuthResponse;
import com.syncstream.dto.LoginRequest;
import com.syncstream.dto.RegisterRequest;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.UserRepository;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.security.TotpService;
import com.syncstream.service.RoomService;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import com.syncstream.service.PresenceService;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.dto.UserPresenceDto;
import com.syncstream.model.PresenceStatus;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Slf4j
/**
 * REST API for user registration and authentication.
 */
public class AuthController {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private PresenceService presenceService;

    @Autowired
    private RedisMessagePublisher redisMessagePublisher;

    @Autowired
    private RoomService roomService;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private TotpService totpService;

    @Autowired
    private Environment environment;

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            Map<String, String> response = new HashMap<>();
            response.put("message", "Username is already taken!");
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            Map<String, String> response = new HashMap<>();
            response.put("message", "Email is already registered!");
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }

        User user = User.builder()
                .username(registerRequest.getUsername())
                .email(registerRequest.getEmail())
                .displayName(registerRequest.getDisplayName())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .createdAt(Instant.now())
                .gender(registerRequest.getGender())
                .avatar(registerRequest.getAvatar())
                .themeColor("purple")
                .notificationsEnabled(true)
                .publicKey(registerRequest.getPublicKey())
                .encryptedPrivateKey(registerRequest.getEncryptedPrivateKey())
                .build();

        userRepository.save(user);

        // Auto join #general room
        try {
            Room generalRoom = roomService.getOrCreateGlobalRoom(user.getId());
            if (!generalRoom.getMembers().contains(user.getId())) {
                roomService.joinRoom(generalRoom.getId(), user.getId());
            }
        } catch (Exception e) {
            // Silently ignore auto-join failures
        }

        // Auto authenticate after registration
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        registerRequest.getUsername(),
                        registerRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        return ResponseEntity.ok(new AuthResponse(
                jwt, user.getId(), user.getUsername(), user.getGender(), user.getAvatar(),
                user.getBio(), user.getThemeColor(), user.getNotificationsEnabled(),
                user.getPublicKey(), user.getEncryptedPrivateKey(),
                user.getDisplayName(), user.getCreatedAt(), user.getTitle(), user.getLocation(),
                user.getStatusEmoji(), user.getCustomStatusText(), user.getBadges()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getUsername(),
                        loginRequest.getPassword()
                )
        );

        User principalUser = (User) authentication.getPrincipal();
        User user = userRepository.findById(principalUser.getId()).orElse(principalUser);

        if (Boolean.TRUE.equals(user.getTwoFactorEnabled())) {
            String secret = user.getTwoFactorSecret();
            if (secret == null || secret.isBlank()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                        "requiresTwoFactor", true,
                        "message", "Two-factor authentication setup is incomplete. Contact support or reset 2FA."
                ));
            }
            if (loginRequest.getTwoFactorCode() == null || loginRequest.getTwoFactorCode().isBlank()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                        "requiresTwoFactor", true,
                        "message", "Two-factor authentication code is required."
                ));
            }
            if (!totpService.verifyCode(secret, loginRequest.getTwoFactorCode())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                        "requiresTwoFactor", true,
                        "message", "Invalid two-factor authentication code."
                ));
            }
        }

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        // Auto join #general room for existing users
        try {
            Room generalRoom = roomService.getOrCreateGlobalRoom(user.getId());
            if (!generalRoom.getMembers().contains(user.getId())) {
                roomService.joinRoom(generalRoom.getId(), user.getId());
            }
        } catch (Exception e) {
            // Silently ignore auto-join failures
        }

        return ResponseEntity.ok(new AuthResponse(
                jwt, user.getId(), user.getUsername(), user.getGender(), user.getAvatar(),
                user.getBio(), user.getThemeColor(), user.getNotificationsEnabled(),
                user.getPublicKey(), user.getEncryptedPrivateKey(),
                user.getDisplayName(), user.getCreatedAt(), user.getTitle(), user.getLocation(),
                user.getStatusEmoji(), user.getCustomStatusText(), user.getBadges()
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized");
        }
        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("displayName", user.getDisplayName());
        response.put("createdAt", user.getCreatedAt());
        response.put("gender", user.getGender());
        response.put("avatar", user.getAvatar());
        response.put("bio", user.getBio());
        response.put("title", user.getTitle());
        response.put("location", user.getLocation());
        response.put("statusEmoji", user.getStatusEmoji());
        response.put("customStatusText", user.getCustomStatusText());
        response.put("badges", user.getBadges());
        response.put("themeColor", user.getThemeColor());
        response.put("notificationsEnabled", user.getNotificationsEnabled());
        response.put("twoFactorEnabled", Boolean.TRUE.equals(user.getTwoFactorEnabled()));
        response.put("publicKey", user.getPublicKey());
        response.put("encryptedPrivateKey", user.getEncryptedPrivateKey());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized");
        }

        String gender = request.get("gender");
        String avatar = request.get("avatar");
        String bio = request.get("bio");
        String themeColor = request.get("themeColor");

        if (gender != null) user.setGender(gender);
        if (avatar != null) user.setAvatar(avatar);
        if (bio != null) user.setBio(bio);
        if (themeColor != null) user.setThemeColor(themeColor);

        userRepository.save(user);

        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("gender", user.getGender());
        response.put("avatar", user.getAvatar());
        response.put("bio", user.getBio());
        response.put("themeColor", user.getThemeColor());

        return ResponseEntity.ok(response);
    }

    @PutMapping("/settings")
    public ResponseEntity<?> updateSettings(
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized");
        }

        String themeColor = (String) request.get("themeColor");
        Boolean notificationsEnabled = (Boolean) request.get("notificationsEnabled");
        Boolean twoFactorEnabled = (Boolean) request.get("twoFactorEnabled");

        if (themeColor != null) user.setThemeColor(themeColor);
        if (notificationsEnabled != null) user.setNotificationsEnabled(notificationsEnabled);
        if (Boolean.FALSE.equals(twoFactorEnabled)) {
            user.setTwoFactorEnabled(false);
            user.setTwoFactorSecret(null);
        }

        userRepository.save(user);

        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("themeColor", user.getThemeColor());
        response.put("notificationsEnabled", user.getNotificationsEnabled());
        response.put("twoFactorEnabled", Boolean.TRUE.equals(user.getTwoFactorEnabled()));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/2fa/setup")
    public ResponseEntity<?> setupTwoFactor(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Unauthorized"));
        }
        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        String secret = totpService.generateSecret();
        user.setTwoFactorSecret(secret);
        userRepository.save(user);
        String otpauthUri = totpService.buildOtpAuthUri("SyncStream", user.getUsername(), secret);
        return ResponseEntity.ok(Map.of(
                "secret", secret,
                "otpauthUri", otpauthUri
        ));
    }

    @PostMapping("/2fa/enable")
    public ResponseEntity<?> enableTwoFactor(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Unauthorized"));
        }
        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        String code = request.get("code");
        if (user.getTwoFactorSecret() == null || !totpService.verifyCode(user.getTwoFactorSecret(), code)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid verification code."));
        }
        user.setTwoFactorEnabled(true);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("twoFactorEnabled", true, "message", "Two-factor authentication enabled."));
    }

    @PostMapping("/2fa/disable")
    public ResponseEntity<?> disableTwoFactor(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Unauthorized"));
        }
        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        String password = request.get("password");
        if (password == null || !passwordEncoder.matches(password, user.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Current password is required to disable 2FA."));
        }
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("twoFactorEnabled", false, "message", "Two-factor authentication disabled."));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        String identifier = request.get("identifier");
        if (identifier != null && !identifier.isBlank()) {
            String trimmed = identifier.trim();
            userRepository.findByUsername(trimmed)
                    .or(() -> userRepository.findByEmail(trimmed))
                    .ifPresent(user -> {
                        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
                        user.setResetTokenHash(sha256Hex(code));
                        user.setResetTokenExpiresAt(Instant.now().plusSeconds(900));
                        userRepository.save(user);
                        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");
                        if (!isProd) {
                            log.info("[DEV] Password reset code generated for user '{}': {}", user.getUsername(), code);
                        }
                    });
        }
        return ResponseEntity.ok(Map.of(
                "message",
                "If an account matches that username or email, a 6-digit password reset code has been issued."
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String identifier = request.get("identifier");
        String code = request.get("code");
        String newPassword = request.get("newPassword");

        if (identifier == null || identifier.isBlank() || code == null || code.isBlank()
                || newPassword == null || newPassword.length() < 8) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Username/email, 6-digit reset code, and a new password (min 8 chars) are required."
            ));
        }

        String trimmed = identifier.trim();
        User user = userRepository.findByUsername(trimmed)
                .or(() -> userRepository.findByEmail(trimmed))
                .orElse(null);
        if (user == null || user.getResetTokenHash() == null || user.getResetTokenExpiresAt() == null
                || user.getResetTokenExpiresAt().isBefore(Instant.now())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired reset code."));
        }

        byte[] expected = user.getResetTokenHash().getBytes(StandardCharsets.UTF_8);
        byte[] actual = sha256Hex(code.trim()).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, actual)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired reset code."));
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetTokenHash(null);
        user.setResetTokenExpiresAt(null);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Password has been reset successfully. You can now log in."));
    }

    private String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    @PutMapping("/password")
    public ResponseEntity<?> updatePassword(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Unauthorized"));
        }

        String currentPassword = request.get("currentPassword");
        String newPassword = request.get("newPassword");

        if (currentPassword == null || currentPassword.isEmpty() || newPassword == null || newPassword.length() < 8) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Current password is required and new password must be at least 8 characters."));
        }

        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Current password is incorrect."));
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PutMapping("/status")
    public ResponseEntity<?> updateStatus(@AuthenticationPrincipal User currentUser, @RequestBody Map<String, Object> request) {
        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        String statusStr = (String) request.get("status");
        String customStatusText = (String) request.get("customStatusText");
        String statusEmoji = (String) request.get("statusEmoji");

        if (statusStr != null) {
            try {
                user.setStatusPreference(PresenceStatus.valueOf(statusStr));
            } catch (IllegalArgumentException e) {
                // Invalid status
            }
        }
        
        
        if (request.containsKey("customStatusText")) {
            user.setCustomStatusText(customStatusText);
        }
        if (request.containsKey("statusEmoji")) {
            user.setStatusEmoji(statusEmoji);
        }
        userRepository.save(user);

        // Update in Redis and broadcast
        PresenceStatus currentStatus = user.getStatusPreference() != null ? user.getStatusPreference() : PresenceStatus.ONLINE;
        UserPresenceDto presence = presenceService.updateUserStatus(user.getId(), currentStatus);
        redisMessagePublisher.publish("syncstream:presence", presence);

        return ResponseEntity.ok(presence);
    }

    @PutMapping("/spotify")
    public ResponseEntity<?> updateSpotify(
            @AuthenticationPrincipal User userDetails,
            @RequestBody Map<String, Object> request) {
            
        User user = userRepository.findById(userDetails.getId()).orElse(null);
        if (user == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        boolean isListening = Boolean.TRUE.equals(request.get("isListening"));
        String trackId = (String) request.get("spotifyTrackId");
        String trackName = (String) request.get("spotifyTrackName");
        String artist = (String) request.get("spotifyArtist");
        String albumArt = (String) request.get("spotifyAlbumArt");

        UserPresenceDto presence = presenceService.updateSpotifyPresence(
                user.getId(), isListening, trackId, trackName, artist, albumArt);
                
        if (presence != null) {
            redisMessagePublisher.publish("syncstream:presence", presence);
            return ResponseEntity.ok(presence);
        }
        return ResponseEntity.badRequest().body("Presence not initialized");
    }

    @GetMapping("/presence")
    public ResponseEntity<?> getMyPresence(@AuthenticationPrincipal User userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(presenceService.getUserPresence(userDetails.getId()));
    }
}

