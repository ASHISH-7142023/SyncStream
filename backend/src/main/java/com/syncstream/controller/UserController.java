package com.syncstream.controller;

import com.syncstream.dto.UpdateProfileRequest;
import com.syncstream.dto.UserDto;
import com.syncstream.model.Message;
import com.syncstream.model.PresenceStatus;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.NotificationRepository;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.UserRepository;
import com.syncstream.service.PresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.ObjectOperators;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
    private final MongoTemplate mongoTemplate;

    @GetMapping("/me/stats")
    public ResponseEntity<Map<String, Long>> getMyStats(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String userId = currentUser.getId();
        String username = currentUser.getUsername();

        List<Room> userRooms = roomRepository.findByMembersContaining(userId);
        List<String> roomIds = userRooms.stream().map(Room::getId).collect(Collectors.toList());

        long roomsCount = userRooms.size();
        long messagesCount = messageRepository.countBySenderId(userId);
        long threadsCount = messageRepository.countBySenderIdAndParentIdIsNotNull(userId);
        long mentionsCount = notificationRepository.countByUserIdAndType(userId, "MENTION");
        long reactionsCount = countUserReactionsInRooms(roomIds, username, userId);

        long bookmarksCount = userRepository.findById(userId)
                .map(u -> u.getBookmarkedMessageIds() != null ? (long) u.getBookmarkedMessageIds().size() : 0L)
                .orElse(0L);

        Map<String, Long> stats = new HashMap<>();
        stats.put("roomsCount", roomsCount);
        stats.put("messagesCount", messagesCount);
        stats.put("threadsCount", threadsCount);
        stats.put("mentionsCount", mentionsCount);
        stats.put("reactionsCount", reactionsCount);
        stats.put("bookmarksCount", bookmarksCount);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/me/workspace-summary")
    public ResponseEntity<Map<String, Object>> getWorkspaceSummary(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        List<String> roomIds = roomRepository.findByMembersContaining(currentUser.getId()).stream()
                .map(Room::getId)
                .collect(Collectors.toList());

        long messagesToday = 0L;
        long filesShared = 0L;
        Map<String, Long> roomMessageCounts = new HashMap<>();
        if (!roomIds.isEmpty()) {
            Instant since = Instant.now().minus(24, ChronoUnit.HOURS);
            messagesToday = mongoTemplate.count(
                    Query.query(Criteria.where("roomId").in(roomIds).and("createdAt").gte(since)),
                    Message.class);
            filesShared = mongoTemplate.count(
                    Query.query(Criteria.where("roomId").in(roomIds).and("attachmentId").ne(null)),
                    Message.class);
            for (String roomId : roomIds) {
                roomMessageCounts.put(roomId, messageRepository.countByRoomId(roomId));
            }
        }

        return ResponseEntity.ok(Map.of(
                "messagesToday", messagesToday,
                "filesShared", filesShared,
                "roomMessageCounts", roomMessageCounts
        ));
    }

    private long countUserReactionsInRooms(List<String> roomIds, String username, String userId) {
        if (roomIds == null || roomIds.isEmpty()) {
            return 0L;
        }
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("roomId").in(roomIds).and("reactions").exists(true)),
                Aggregation.project().and(ObjectOperators.ObjectToArray.valueOfToArray("reactions")).as("pairs"),
                Aggregation.unwind("pairs"),
                Aggregation.match(Criteria.where("pairs.v").in(username, userId)),
                Aggregation.count().as("total")
        );
        AggregationResults<Map> results = mongoTemplate.aggregate(aggregation, Message.class, Map.class);
        Map mapped = results.getUniqueMappedResult();
        if (mapped == null || mapped.get("total") == null) {
            return 0L;
        }
        return ((Number) mapped.get("total")).longValue();
    }

    @GetMapping("/me/bookmarks")
    public ResponseEntity<Set<String>> getMyBookmarks(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Set<String> ids = userRepository.findById(currentUser.getId())
                .map(u -> u.getBookmarkedMessageIds() != null ? u.getBookmarkedMessageIds() : Set.<String>of())
                .orElse(Set.of());
        return ResponseEntity.ok(ids);
    }

    @PostMapping("/me/bookmarks/{messageId}")
    public ResponseEntity<?> toggleBookmark(
            @PathVariable String messageId,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Message message = messageRepository.findById(messageId).orElse(null);
        if (message == null) {
            return ResponseEntity.notFound().build();
        }
        Room room = roomRepository.findById(message.getRoomId()).orElse(null);
        if (room == null || room.getMembers() == null || !room.getMembers().contains(currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to bookmark this message"));
        }

        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (user.getBookmarkedMessageIds() == null) {
            user.setBookmarkedMessageIds(new HashSet<>());
        }

        boolean bookmarked;
        if (user.getBookmarkedMessageIds().contains(messageId)) {
            user.getBookmarkedMessageIds().remove(messageId);
            bookmarked = false;
        } else {
            user.getBookmarkedMessageIds().add(messageId);
            bookmarked = true;
        }
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "bookmarked", bookmarked,
                "bookmarksCount", user.getBookmarkedMessageIds().size(),
                "bookmarkedMessageIds", user.getBookmarkedMessageIds()
        ));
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
