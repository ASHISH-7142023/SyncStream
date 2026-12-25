package com.syncstream.service;

import com.syncstream.model.Room;
import com.syncstream.repository.RoomRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;

@Service
/**
 * Service for room management, access control, and metadata.
 */
public class RoomService {

    @Autowired
    private RoomRepository roomRepository;

    public Room createRoom(String name, String description, String ownerId, boolean isVoiceChannel) {
        return createRoom(name, description, ownerId, isVoiceChannel, false, false, 0);
    }

    public Room createRoom(String name, String description, String ownerId, boolean isVoiceChannel,
                           boolean isPrivate, boolean onlyAdminsPost, int slowModeSeconds) {
        if (roomRepository.existsByName(name)) {
            throw new IllegalArgumentException("Room name already exists");
        }
        String inviteCode = isPrivate
                ? java.util.UUID.randomUUID().toString().replace("-", "").substring(0, 16)
                : null;
        Room room = Room.builder()
                .name(name)
                .description(description)
                .ownerId(ownerId)
                .isVoiceChannel(isVoiceChannel)
                .isPrivate(isPrivate)
                .inviteCode(inviteCode)
                .onlyAdminsPost(onlyAdminsPost)
                .slowModeSeconds(Math.max(0, slowModeSeconds))
                .members(new HashSet<>())
                .admins(new HashSet<>())
                .moderators(new HashSet<>())
                .bannedUsers(new HashSet<>())
                .mutedUsers(new HashSet<>())
                .createdAt(Instant.now())
                .build();
        
        room.getMembers().add(ownerId);
        room.getAdmins().add(ownerId);
        return roomRepository.save(room);
    }

    public List<Room> getAllRooms() {
        if (!roomRepository.existsByName("General")) {
            getOrCreateGlobalRoom("system");
        }
        if (!roomRepository.existsByName("voice-lounge")) {
            getOrCreateDefaultVoiceLounge("system");
        }
        return roomRepository.findAll();
    }

    public Room getOrCreateDefaultVoiceLounge(String ownerId) {
        return roomRepository.findByName("voice-lounge").orElseGet(() -> {
            Room room = Room.builder()
                    .id("voice-lounge")
                    .name("voice-lounge")
                    .description("Always-on drop-in audio lounge")
                    .ownerId(ownerId)
                    .isVoiceChannel(true)
                    .members(new HashSet<>())
                    .admins(new HashSet<>())
                    .moderators(new HashSet<>())
                    .bannedUsers(new HashSet<>())
                    .createdAt(Instant.now())
                    .build();
            room.getMembers().add(ownerId);
            room.getAdmins().add(ownerId);
            return roomRepository.save(room);
        });
    }

    public boolean canJoinVoiceLounge(String roomId, String userId) {
        return roomRepository.findById(roomId)
                .map(room -> room.isVoiceChannel()
                        && !room.isDirectMessage()
                        && (room.getBannedUsers() == null || !room.getBannedUsers().contains(userId)))
                .orElse(false);
    }

    public Room getOrCreateGlobalRoom(String ownerId) {
        return roomRepository.findByName("General").orElseGet(() -> {
            Room room = Room.builder()
                    .id("general")
                    .name("General")
                    .description("Global chat for everyone")
                    .ownerId(ownerId)
                    .isVoiceChannel(false)
                    .members(new HashSet<>())
                    .admins(new HashSet<>())
                    .moderators(new HashSet<>())
                    .bannedUsers(new HashSet<>())
                    .createdAt(Instant.now())
                    .build();
            room.getMembers().add(ownerId);
            room.getAdmins().add(ownerId);
            return roomRepository.save(room);
        });
    }

    public Optional<Room> getRoomById(String roomId) {
        return roomRepository.findById(roomId);
    }

    public void deleteRoom(String roomId, String userId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        
        if (!room.getOwnerId().equals(userId)) {
            throw new SecurityException("Only room owner can delete this room");
        }
        
        roomRepository.delete(room);
    }

    public Room joinRoom(String roomId, String userId) {
        return joinRoom(roomId, userId, null);
    }

    public Room joinRoom(String roomId, String userId, String inviteCode) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));

        if (room.isDirectMessage()) {
            throw new SecurityException("Cannot join a direct message room");
        }
        
        if (room.getBannedUsers() != null && room.getBannedUsers().contains(userId)) {
            throw new SecurityException("You are banned from this room");
        }

        if (room.isPrivate() && (room.getMembers() == null || !room.getMembers().contains(userId))) {
            if (room.getInviteCode() == null || !room.getInviteCode().equals(inviteCode)) {
                throw new SecurityException("This room is private. A valid invite link is required to join.");
            }
        }
        
        room.getMembers().add(userId);
        return roomRepository.save(room);
    }

    public Room leaveRoom(String roomId, String userId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        
        room.getMembers().remove(userId);
        return roomRepository.save(room);
    }

    public boolean isMember(String roomId, String userId) {
        return roomRepository.findById(roomId)
                .map(room -> room.getMembers().contains(userId))
                .orElse(false);
    }

    public Room getOrCreateDirectMessageRoom(String userId1, String userId2) {
        if (userId1.equals(userId2)) {
            throw new IllegalArgumentException("Cannot create DM with yourself");
        }
        return roomRepository.findDirectMessageRoom(userId1, userId2)
                .orElseGet(() -> {
                    Room room = Room.builder()
                            .name("DM-" + userId1 + "-" + userId2)
                            .isDirectMessage(true)
                            .members(new HashSet<>(java.util.Arrays.asList(userId1, userId2)))
                            .createdAt(Instant.now())
                            .build();
                    return roomRepository.save(room);
                });
    }

    public List<Room> getUserRooms(String userId) {
        return roomRepository.findByMembersContaining(userId);
    }

    public boolean isOwner(Room room, String userId) {
        return room.getOwnerId().equals(userId);
    }

    public boolean isAdmin(Room room, String userId) {
        return isOwner(room, userId) || room.getAdmins().contains(userId);
    }

    public boolean isModerator(Room room, String userId) {
        return isAdmin(room, userId) || room.getModerators().contains(userId);
    }

    public boolean canManageWebhooks(Room room, String userId) {
        if (room == null || userId == null) {
            return false;
        }
        return isAdmin(room, userId) || hasCustomPermission(room, userId, "MANAGE_WEBHOOKS");
    }

    public boolean canPinMessages(Room room, String userId) {
        if (room == null || userId == null) {
            return false;
        }
        return isModerator(room, userId) || hasCustomPermission(room, userId, "PIN_MESSAGES");
    }

    public boolean canMuteUsers(Room room, String userId) {
        if (room == null || userId == null) {
            return false;
        }
        return isModerator(room, userId) || hasCustomPermission(room, userId, "MUTE_USERS");
    }

    public Room muteUser(String roomId, String targetUserId, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!canMuteUsers(room, requesterId)) {
            throw new SecurityException("You do not have permission to mute users");
        }
        if (room.getOwnerId().equals(targetUserId)) {
            throw new SecurityException("Cannot mute the room owner");
        }
        if (isAdmin(room, targetUserId) && !isOwner(room, requesterId)) {
            throw new SecurityException("Only the owner can mute an Admin");
        }
        if (isModerator(room, targetUserId) && !isAdmin(room, requesterId)) {
            throw new SecurityException("Only an Admin can mute a Moderator");
        }
        if (room.getMutedUsers() == null) {
            room.setMutedUsers(new HashSet<>());
        }
        room.getMutedUsers().add(targetUserId);
        return roomRepository.save(room);
    }

    public Room unmuteUser(String roomId, String targetUserId, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!canMuteUsers(room, requesterId)) {
            throw new SecurityException("You do not have permission to unmute users");
        }
        if (room.getMutedUsers() != null) {
            room.getMutedUsers().remove(targetUserId);
        }
        return roomRepository.save(room);
    }

    public boolean canSendMessages(String roomId, String userId) {
        if (roomId == null || userId == null) {
            return false;
        }
        return roomRepository.findById(roomId)
                .map(room -> room.getMembers() != null
                        && room.getMembers().contains(userId)
                        && (room.getMutedUsers() == null || !room.getMutedUsers().contains(userId))
                        && (!room.isOnlyAdminsPost() || isModerator(room, userId))
                        && (isModerator(room, userId) || !hasCustomPermission(room, userId, "READ_ONLY")))
                .orElse(false);
    }

    private boolean hasCustomPermission(Room room, String userId, String permission) {
        String assignedRoleId = room.getMemberRoles() != null ? room.getMemberRoles().get(userId) : null;
        if (assignedRoleId == null || room.getCustomRoles() == null) {
            return false;
        }
        return room.getCustomRoles().stream()
                .filter(role -> assignedRoleId.equals(role.getId()) && role.getPermissions() != null)
                .anyMatch(role -> role.getPermissions().contains(permission));
    }

    public Room updateRole(String roomId, String targetUserId, String role, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                
        if (!room.getMembers().contains(targetUserId)) {
            throw new IllegalArgumentException("User is not a member of this room");
        }
        
        if (room.getOwnerId().equals(targetUserId)) {
            throw new SecurityException("Cannot change the role of the room owner");
        }
        
        boolean requesterIsOwner = isOwner(room, requesterId);
        boolean requesterIsAdmin = isAdmin(room, requesterId);
        
        if ("ADMIN".equalsIgnoreCase(role)) {
            if (!requesterIsOwner) throw new SecurityException("Only the owner can promote to Admin");
            room.getAdmins().add(targetUserId);
            room.getModerators().remove(targetUserId);
        } else if ("MODERATOR".equalsIgnoreCase(role)) {
            if (!requesterIsAdmin) throw new SecurityException("Only Admins can promote to Moderator");
            room.getModerators().add(targetUserId);
            room.getAdmins().remove(targetUserId);
        } else if ("MEMBER".equalsIgnoreCase(role)) {
            if (room.getAdmins().contains(targetUserId) && !requesterIsOwner) {
                throw new SecurityException("Only the owner can demote an Admin");
            }
            if (!requesterIsAdmin) throw new SecurityException("Only Admins can demote a Moderator");
            room.getAdmins().remove(targetUserId);
            room.getModerators().remove(targetUserId);
        } else {
            throw new IllegalArgumentException("Invalid role");
        }
        
        return roomRepository.save(room);
    }

    public Room kickUser(String roomId, String targetUserId, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                
        if (room.getOwnerId().equals(targetUserId)) {
            throw new SecurityException("Cannot kick the room owner");
        }
        
        if (isAdmin(room, targetUserId) && !isOwner(room, requesterId)) {
            throw new SecurityException("Only the owner can kick an Admin");
        }
        
        if (isModerator(room, targetUserId) && !isAdmin(room, requesterId)) {
            throw new SecurityException("Only an Admin can kick a Moderator");
        }
        
        if (!isModerator(room, requesterId)) {
            throw new SecurityException("You do not have permission to kick users");
        }
        
        room.getMembers().remove(targetUserId);
        room.getAdmins().remove(targetUserId);
        room.getModerators().remove(targetUserId);
        return roomRepository.save(room);
    }

    public Room banUser(String roomId, String targetUserId, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                
        if (room.getOwnerId().equals(targetUserId)) {
            throw new SecurityException("Cannot ban the room owner");
        }
        
        if (isAdmin(room, targetUserId) && !isOwner(room, requesterId)) {
            throw new SecurityException("Only the owner can ban an Admin");
        }
        
        if (isModerator(room, targetUserId) && !isAdmin(room, requesterId)) {
            throw new SecurityException("Only an Admin can ban a Moderator");
        }
        
        if (!isModerator(room, requesterId)) {
            throw new SecurityException("You do not have permission to ban users");
        }
        
        room.getMembers().remove(targetUserId);
        room.getAdmins().remove(targetUserId);
        room.getModerators().remove(targetUserId);
        room.getBannedUsers().add(targetUserId);
        return roomRepository.save(room);
    }

    public Room unbanUser(String roomId, String targetUserId, String requesterId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                
        if (!isModerator(room, requesterId)) {
            throw new SecurityException("You do not have permission to unban users");
        }
        
        room.getBannedUsers().remove(targetUserId);
        return roomRepository.save(room);
    }

    public Room addCustomRole(String roomId, String name, String color, java.util.Set<String> permissions, String requesterId) {
        Room room = roomRepository.findById(roomId).orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!isAdmin(room, requesterId)) {
            throw new SecurityException("Only admins can manage custom roles");
        }
        com.syncstream.model.CustomRole role = com.syncstream.model.CustomRole.builder()
                .name(name)
                .color(color)
                .permissions(permissions)
                .build();
        room.getCustomRoles().add(role);
        return roomRepository.save(room);
    }

    public Room updateCustomRole(String roomId, String roleId, String name, String color, java.util.Set<String> permissions, String requesterId) {
        Room room = roomRepository.findById(roomId).orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!isAdmin(room, requesterId)) {
            throw new SecurityException("Only admins can manage custom roles");
        }
        room.getCustomRoles().stream()
                .filter(r -> r.getId().equals(roleId))
                .findFirst()
                .ifPresent(r -> {
                    if (name != null) r.setName(name);
                    if (color != null) r.setColor(color);
                    if (permissions != null) r.setPermissions(permissions);
                });
        return roomRepository.save(room);
    }

    public Room assignCustomRole(String roomId, String targetUserId, String roleId, String requesterId) {
        Room room = roomRepository.findById(roomId).orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!isAdmin(room, requesterId)) {
            throw new SecurityException("Only admins can manage member roles");
        }
        if (!room.getMembers().contains(targetUserId)) {
            throw new IllegalArgumentException("User is not a member of the room");
        }
        if (roleId == null || roleId.isEmpty()) {
            room.getMemberRoles().remove(targetUserId);
        } else {
            boolean roleExists = room.getCustomRoles().stream().anyMatch(r -> r.getId().equals(roleId));
            if (!roleExists) throw new IllegalArgumentException("Role not found");
            room.getMemberRoles().put(targetUserId, roleId);
        }
        return roomRepository.save(room);
    }
}

