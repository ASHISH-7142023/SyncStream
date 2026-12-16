package com.syncstream.controller;

import com.syncstream.dto.UpdateProfileRequest;
import com.syncstream.dto.UserDto;
import com.syncstream.model.Message;
import com.syncstream.model.User;
import com.syncstream.model.PresenceStatus;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.NotificationRepository;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.UserRepository;
import com.syncstream.service.PresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final PresenceService presenceService;
    private final MessageRepository messageRepository;
    private final RoomRepository roomRepository;
    private final NotificationRepository notificationRepository;

    @GetMapping("/me/stats")
    public ResponseEntity<Map<String, Long>> getMyStats(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String userId = currentUser.getId();
        String username = currentUser.getUsername();

        long roomsCount = roomRepository.findByMembersContaining(userId).size();
        long messagesCount = messageRepository.countBySenderId(userId);
        long threadsCount = messageRepository.countBySenderIdAndParentIdIsNotNull(userId);
        long mentionsCount = notificationRepository.countByUserIdAndType(userId, "MENTION");

        long reactionsCount = 0;
        for (Message msg : messageRepository.findAllReactionMaps()) {
            if (msg.getReactions() == null) continue;
            for (List<String> reactors : msg.getReactions().values()) {
                if (reactors != null && (reactors.contains(username) || reactors.contains(userId))) {
                    reactionsCount++;
                }
            }
        }

        Map<String, Long> stats = new HashMap<>();
        stats.put("roomsCount", roomsCount);
        stats.put("messagesCount", messagesCount);
        stats.put("threadsCount", threadsCount);
        stats.put("mentionsCount", mentionsCount);
        stats.put("reactionsCount", reactionsCount);
        stats.put("bookmarksCount", 0L);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserDto>> searchUsers(@RequestParam("query") String query) {
        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        
        List<User> users = userRepository.findByUsernameContainingIgnoreCase(query);
        List<UserDto> userDtos = users.stream().map(this::mapToDto).collect(Collectors.toList());
                
        return ResponseEntity.ok(userDtos);
    }

    @GetMapping("/{username}")
    public ResponseEntity<UserDto> getUser(@PathVariable String username) {
        return userRepository.findByUsername(username)
                .map(user -> ResponseEntity.ok(mapToDto(user)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/profile")
    public ResponseEntity<UserDto> updateProfile(
            @AuthenticationPrincipal User currentUser,
            @RequestBody UpdateProfileRequest request) {
        
        return userRepository.findById(currentUser.getId()).map(user -> {
            if (request.getDisplayName() != null) user.setDisplayName(request.getDisplayName());
            if (request.getBio() != null) user.setBio(request.getBio());
            if (request.getTitle() != null) user.setTitle(request.getTitle());
            if (request.getLocation() != null) user.setLocation(request.getLocation());
            if (request.getStatusEmoji() != null) user.setStatusEmoji(request.getStatusEmoji());
            if (request.getCustomStatusText() != null) user.setCustomStatusText(request.getCustomStatusText());
            if (request.getThemeColor() != null) user.setThemeColor(request.getThemeColor());
            if (request.getAvatar() != null) user.setAvatar(request.getAvatar());
            if (request.getBadges() != null) user.setBadges(request.getBadges());
            
            userRepository.save(user);
            
            // Broadcast presence update immediately
            presenceService.updateUserStatus(user.getId(), PresenceStatus.ONLINE);
            
            return ResponseEntity.ok(mapToDto(user));
        }).orElse(ResponseEntity.notFound().build());
    }

    private UserDto mapToDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .avatar(user.getAvatar())
                .gender(user.getGender())
                .createdAt(user.getCreatedAt())
                .themeColor(user.getThemeColor())
                .customStatusText(user.getCustomStatusText())
                .bio(user.getBio())
                .title(user.getTitle())
                .location(user.getLocation())
                .statusEmoji(user.getStatusEmoji())
                .badges(user.getBadges() != null ? user.getBadges() : java.util.Collections.emptyList())
                .build();
    }
}
