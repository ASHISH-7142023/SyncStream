package com.syncstream.controller;

import com.syncstream.model.Message;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.service.MessageService;
import com.syncstream.service.ReadReceiptService;
import com.syncstream.service.RoomService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import com.syncstream.dto.RoomDto;
import com.syncstream.repository.UserRepository;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    @Autowired
    private RoomService roomService;

    @Autowired
    private MessageService messageService;

    @Autowired
    private com.syncstream.service.PresenceService presenceService;

    @Autowired
    private ReadReceiptService readReceiptService;
    
    @Autowired
    private UserRepository userRepository;

    @Autowired(required = false)
    private com.syncstream.service.ActivityService activityService;

    private RoomDto mapToDto(Room room, String currentUserId) {
        boolean isMember = room.getMembers() != null && room.getMembers().contains(currentUserId);
        RoomDto dto = RoomDto.builder()
                .id(room.getId())
                .name(room.getName())
                .description(room.getDescription())
                .isDirectMessage(room.isDirectMessage())
                .isVoiceChannel(room.isVoiceChannel())
                .isPrivate(room.isPrivate())
                .inviteCode(isMember ? room.getInviteCode() : null)
                .onlyAdminsPost(room.isOnlyAdminsPost())
                .slowModeSeconds(room.getSlowModeSeconds())
                .ownerId(room.getOwnerId())
                .members(room.getMembers())
                .admins(room.getAdmins())
                .bannedUsers(room.getBannedUsers())
                .mutedUsers(room.getMutedUsers())
                .createdAt(room.getCreatedAt())
                .userRoles(room.getMemberRoles())
                .memberRoles(room.getMemberRoles())
                .customRoles(room.getCustomRoles())
                .build();
                
        if (room.isDirectMessage() && room.getMembers() != null) {
            String otherUserId = room.getMembers().stream()
                    .filter(id -> !id.equals(currentUserId))
                    .findFirst()
                    .orElse(currentUserId); // Fallback if self DM
            userRepository.findById(otherUserId).ifPresent(otherUser -> {
                dto.setOtherUsername(otherUser.getUsername());
                dto.setOtherUserAvatar(otherUser.getAvatar());
                dto.setOtherUserPublicKey(otherUser.getPublicKey());
            });
        }
        
        return dto;
    }

    @GetMapping("/{roomId}/presence")
    public ResponseEntity<?> getRoomPresence(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view presence"));
        }

        return roomService.getRoomById(roomId)
                .map(room -> {
                    Map<String, com.syncstream.dto.UserPresenceDto> presenceMap = new HashMap<>();
                    for (String memberId : room.getMembers()) {
                        presenceMap.put(memberId, presenceService.getUserPresence(memberId));
                    }
                    return ResponseEntity.ok(presenceMap);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createRoom(
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal User user) {
        String name = (String) request.get("name");
        String description = (String) request.get("description");
        boolean isVoiceChannel = Boolean.TRUE.equals(request.get("isVoiceChannel"));
        boolean isPrivate = Boolean.TRUE.equals(request.get("isPrivate"));
        boolean onlyAdminsPost = Boolean.TRUE.equals(request.get("onlyAdminsPost"));
        int slowModeSeconds = request.get("slowModeSeconds") instanceof Number
                ? ((Number) request.get("slowModeSeconds")).intValue()
                : 0;

        if (name == null || name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Room name cannot be empty"));
        }

        try {
            Room room = (!isPrivate && !onlyAdminsPost && slowModeSeconds <= 0)
                    ? roomService.createRoom(name.trim(), description, user.getId(), isVoiceChannel)
                    : roomService.createRoom(name.trim(), description, user.getId(), isVoiceChannel, isPrivate, onlyAdminsPost, slowModeSeconds);
            if (activityService != null && room != null) {
                activityService.recordRoomActivity(
                        "ROOM_CREATED",
                        user.getId(),
                        user.getUsername(),
                        room,
                        "Created room #" + room.getName()
                );
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<List<RoomDto>> getAllRooms(@AuthenticationPrincipal User user) {
        List<Room> allRooms = roomService.getAllRooms();
        List<RoomDto> filtered = allRooms.stream()
                .filter(room -> {
                    boolean isMember = room.getMembers() != null && room.getMembers().contains(user.getId());
                    if (room.isDirectMessage()) return isMember;
                    return !room.isPrivate() || isMember;
                })
                .map(room -> mapToDto(room, user.getId()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(filtered);
    }

    @GetMapping("/unread")
    public ResponseEntity<Map<String, Long>> getUnreadCounts(@AuthenticationPrincipal User user) {
        List<String> roomIds = roomService.getAllRooms().stream()
                .filter(room -> room.getMembers().contains(user.getId()))
                .map(Room::getId)
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(readReceiptService.getUnreadCounts(user.getId(), roomIds));
    }

    @GetMapping("/{roomId}")
    public ResponseEntity<?> getRoomById(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        return roomService.getRoomById(roomId)
                .map(room -> {
                    if (!room.getMembers().contains(user.getId())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("message", "You are not a member of this room"));
                    }
                    return ResponseEntity.ok(mapToDto(room, user.getId()));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{roomId}/members/details")
    public ResponseEntity<?> getRoomMemberDetails(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        
        return roomService.getRoomById(roomId)
                .map(room -> {
                    if (!room.getMembers().contains(user.getId())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("message", "You are not a member of this room"));
                    }
                    List<com.syncstream.dto.UserDto> memberDetails = userRepository.findAllById(room.getMembers())
                            .stream()
                            .map(u -> com.syncstream.dto.UserDto.builder()
                                    .id(u.getId())
                                    .username(u.getUsername())
                                    .avatar(u.getAvatar())
                                    .build())
                            .collect(Collectors.toList());
                    return ResponseEntity.ok(memberDetails);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{roomId}")
    public ResponseEntity<?> deleteRoom(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        try {
            roomService.deleteRoom(roomId, user.getId());
            return ResponseEntity.ok(Map.of("message", "Room deleted successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/join")
    public ResponseEntity<?> joinRoom(
            @PathVariable String roomId,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User user) {
        try {
            String inviteCode = body != null ? body.get("inviteCode") : null;
            Room room = (inviteCode == null || inviteCode.isBlank())
                    ? roomService.joinRoom(roomId, user.getId())
                    : roomService.joinRoom(roomId, user.getId(), inviteCode);
            if (activityService != null && room != null && !room.isDirectMessage()) {
                activityService.recordRoomActivity(
                        "ROOM_JOIN",
                        user.getId(),
                        user.getUsername(),
                        room,
                        "Joined #" + room.getName()
                );
            }
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/leave")
    public ResponseEntity<?> leaveRoom(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.leaveRoom(roomId, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{roomId}/messages")
    public ResponseEntity<?> getRoomMessages(
            @PathVariable String roomId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @AuthenticationPrincipal User user) {
        
        // Authorization check: User must be a member of the room
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view messages"));
        }

        Page<Message> messagePage = messageService.getRoomMessages(roomId, page, size);
        
        Map<String, Object> response = new HashMap<>();
        response.put("content", messagePage.getContent());
        response.put("pageNumber", messagePage.getNumber());
        response.put("pageSize", messagePage.getSize());
        response.put("totalElements", messagePage.getTotalElements());
        response.put("totalPages", messagePage.getTotalPages());
        response.put("last", messagePage.isLast());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{roomId}/messages/after")
    public ResponseEntity<?> getMessagesAfter(
            @PathVariable String roomId,
            @RequestParam Long seq,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view messages"));
        }

        return ResponseEntity.ok(messageService.getMessagesAfter(roomId, seq));
    }

    @GetMapping("/{roomId}/messages/{messageId}/replies")
    public ResponseEntity<?> getReplies(
            @PathVariable String roomId,
            @PathVariable String messageId,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view replies"));
        }

        try {
            return ResponseEntity.ok(messageService.getRepliesInRoom(roomId, messageId));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{roomId}/reads")
    public ResponseEntity<?> getRoomReadReceipts(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view read receipts"));
        }

        return ResponseEntity.ok(readReceiptService.getRoomReadReceipts(roomId));
    }

    @GetMapping("/{roomId}/messages/search")
    public ResponseEntity<?> searchMessages(
            @PathVariable String roomId,
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to search messages"));
        }

        Page<Message> messagePage = messageService.searchMessages(roomId, q, page, size);
        
        Map<String, Object> response = new HashMap<>();
        response.put("content", messagePage.getContent());
        response.put("pageNumber", messagePage.getNumber());
        response.put("pageSize", messagePage.getSize());
        response.put("totalElements", messagePage.getTotalElements());
        response.put("totalPages", messagePage.getTotalPages());
        response.put("last", messagePage.isLast());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{roomId}/messages/pinned")
    public ResponseEntity<?> getPinnedMessages(
            @PathVariable String roomId,
            @AuthenticationPrincipal User user) {
        
        if (!roomService.isMember(roomId, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You must be a member of the room to view pinned messages"));
        }

        return ResponseEntity.ok(messageService.getPinnedMessages(roomId));
    }

    @PostMapping("/{roomId}/messages/{messageId}/pin")
    public ResponseEntity<?> togglePin(
            @PathVariable String roomId,
            @PathVariable String messageId,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal User user) {
        Room room = roomService.getRoomById(roomId).orElse(null);
        if (room == null) {
            return ResponseEntity.notFound().build();
        }
        if (user == null || !roomService.isMember(roomId, user.getId())
                || !roomService.canPinMessages(room, user.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You do not have permission to pin messages in this room"));
        }

        Boolean pin = body.get("pinned");
        if (pin == null) pin = true;

        try {
            Message updated = messageService.togglePinInRoom(roomId, messageId, pin);
            return ResponseEntity.ok(updated);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/dm/{targetUserId}")
    public ResponseEntity<?> getOrCreateDirectMessage(
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.getOrCreateDirectMessageRoom(user.getId(), targetUserId);
            return ResponseEntity.ok(mapToDto(room, user.getId()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/roles/{targetUserId}")
    public ResponseEntity<?> updateRole(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        try {
            String role = request.get("role");
            Room room = roomService.updateRole(roomId, targetUserId, role, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/kick/{targetUserId}")
    public ResponseEntity<?> kickUser(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.kickUser(roomId, targetUserId, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/ban/{targetUserId}")
    public ResponseEntity<?> banUser(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.banUser(roomId, targetUserId, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/unban/{targetUserId}")
    public ResponseEntity<?> unbanUser(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.unbanUser(roomId, targetUserId, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/mute/{targetUserId}")
    public ResponseEntity<?> muteUser(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.muteUser(roomId, targetUserId, user.getId());
            return ResponseEntity.ok(mapToDto(room, user.getId()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/unmute/{targetUserId}")
    public ResponseEntity<?> unmuteUser(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User user) {
        try {
            Room room = roomService.unmuteUser(roomId, targetUserId, user.getId());
            return ResponseEntity.ok(mapToDto(room, user.getId()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/custom-roles")
    public ResponseEntity<?> addCustomRole(
            @PathVariable String roomId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal User user) {
        try {
            String name = (String) request.get("name");
            String color = (String) request.get("color");
            List<String> permsList = (List<String>) request.get("permissions");
            java.util.Set<String> permissions = permsList != null ? new java.util.HashSet<>(permsList) : new java.util.HashSet<>();
            Room room = roomService.addCustomRole(roomId, name, color, permissions, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{roomId}/custom-roles/{roleId}")
    public ResponseEntity<?> updateCustomRole(
            @PathVariable String roomId,
            @PathVariable String roleId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal User user) {
        try {
            String name = (String) request.get("name");
            String color = (String) request.get("color");
            List<String> permsList = (List<String>) request.get("permissions");
            java.util.Set<String> permissions = permsList != null ? new java.util.HashSet<>(permsList) : null;
            Room room = roomService.updateCustomRole(roomId, roleId, name, color, permissions, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{roomId}/members/{targetUserId}/role")
    public ResponseEntity<?> assignCustomRole(
            @PathVariable String roomId,
            @PathVariable String targetUserId,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        try {
            String roleId = request.get("roleId");
            Room room = roomService.assignCustomRole(roomId, targetUserId, roleId, user.getId());
            return ResponseEntity.ok(room);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        }
    }
}
