package com.syncstream.service;

import com.syncstream.model.Room;
import com.syncstream.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public /**
 * Unit tests for room creation, access control, and metadata.
 */
class RoomServiceTest {

    @Mock
    private RoomRepository roomRepository;

    @InjectMocks
    private RoomService roomService;

    private Room mockRoom;

    @BeforeEach
    void setUp() {
        mockRoom = Room.builder()
                .id("room-123")
                .name("developers")
                .description("Dev room")
                .ownerId("user-1")
                .build();
    }

    @Test
    void testCreateRoom() {
        when(roomRepository.existsByName("developers")).thenReturn(false);
        when(roomRepository.save(any(Room.class))).thenReturn(mockRoom);

        Room created = roomService.createRoom("developers", "Dev room", "user-1", false);

        assertNotNull(created);
        assertEquals("developers", created.getName());
        verify(roomRepository, times(1)).save(any(Room.class));
    }

    @Test
    void testDeleteRoom_Success() {
        when(roomRepository.findById("room-123")).thenReturn(Optional.of(mockRoom));

        roomService.deleteRoom("room-123", "user-1");

        verify(roomRepository, times(1)).delete(mockRoom);
    }

    @Test
    void testDeleteRoom_Forbidden() {
        when(roomRepository.findById("room-123")).thenReturn(Optional.of(mockRoom));

        assertThrows(SecurityException.class, () -> {
            roomService.deleteRoom("room-123", "user-2");
        });

        verify(roomRepository, never()).delete(any(Room.class));
    }

    @Test
    void testCanSendMessages_BlocksReadOnlyRole() {
        com.syncstream.model.CustomRole readOnly = com.syncstream.model.CustomRole.builder()
                .id("ro-1")
                .name("Muted")
                .permissions(java.util.Set.of("READ_ONLY"))
                .build();
        Room room = Room.builder()
                .id("room-ro")
                .ownerId("owner-1")
                .members(new java.util.HashSet<>(java.util.Arrays.asList("owner-1", "user-2", "user-3")))
                .customRoles(java.util.List.of(readOnly))
                .memberRoles(java.util.Map.of("user-2", "ro-1"))
                .build();

        when(roomRepository.findById("room-ro")).thenReturn(Optional.of(room));

        assertFalse(roomService.canSendMessages("room-ro", "user-2"));
        assertTrue(roomService.canSendMessages("room-ro", "user-3"));
        assertTrue(roomService.canSendMessages("room-ro", "owner-1"));
    }

    @Test
    void testPrivateRoomJoin_requiresValidInviteCode() {
        Room privateRoom = Room.builder()
                .id("room-priv")
                .ownerId("owner-1")
                .isPrivate(true)
                .inviteCode("secret123")
                .members(new java.util.HashSet<>(java.util.List.of("owner-1")))
                .bannedUsers(new java.util.HashSet<>())
                .build();

        when(roomRepository.findById("room-priv")).thenReturn(Optional.of(privateRoom));
        when(roomRepository.save(any(Room.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(SecurityException.class, () -> roomService.joinRoom("room-priv", "user-2", "wrong"));
        Room joined = roomService.joinRoom("room-priv", "user-2", "secret123");
        assertTrue(joined.getMembers().contains("user-2"));
    }

    @Test
    void testMuteUser_withCustomPermissionBlocksSending() {
        com.syncstream.model.CustomRole modRole = com.syncstream.model.CustomRole.builder()
                .id("r-mute")
                .name("Muter")
                .permissions(java.util.Set.of("MUTE_USERS"))
                .build();
        Room room = Room.builder()
                .id("room-mute")
                .ownerId("owner-1")
                .members(new java.util.HashSet<>(java.util.Arrays.asList("owner-1", "muter-1", "target-1")))
                .admins(new java.util.HashSet<>(java.util.List.of("owner-1")))
                .moderators(new java.util.HashSet<>())
                .mutedUsers(new java.util.HashSet<>())
                .customRoles(java.util.List.of(modRole))
                .memberRoles(java.util.Map.of("muter-1", "r-mute"))
                .build();

        when(roomRepository.findById("room-mute")).thenReturn(Optional.of(room));
        when(roomRepository.save(any(Room.class))).thenAnswer(inv -> inv.getArgument(0));

        Room muted = roomService.muteUser("room-mute", "target-1", "muter-1");
        assertTrue(muted.getMutedUsers().contains("target-1"));
        assertFalse(roomService.canSendMessages("room-mute", "target-1"));

        Room unmuted = roomService.unmuteUser("room-mute", "target-1", "muter-1");
        assertFalse(unmuted.getMutedUsers().contains("target-1"));
        assertTrue(roomService.canSendMessages("room-mute", "target-1"));
    }
}

