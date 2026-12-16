package com.syncstream.controller;

import com.syncstream.dto.AuthResponse;
import com.syncstream.dto.LoginRequest;
import com.syncstream.dto.RegisterRequest;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.UserRepository;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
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

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
/**
 * REST API for user registration and authentication.
 */
public class AuthController {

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

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);
        User user = (User) authentication.getPrincipal();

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

        if (themeColor != null) user.setThemeColor(themeColor);
        if (notificationsEnabled != null) user.setNotificationsEnabled(notificationsEnabled);

        userRepository.save(user);

        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("themeColor", user.getThemeColor());
        response.put("notificationsEnabled", user.getNotificationsEnabled());

        return ResponseEntity.ok(response);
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
}

