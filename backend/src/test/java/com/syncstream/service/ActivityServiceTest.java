package com.syncstream.service;

import com.syncstream.model.ActivityEvent;
import com.syncstream.model.Room;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.repository.ActivityEventRepository;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.RoomRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ActivityServiceTest {

    @Mock
    private ActivityEventRepository activityEventRepository;

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private RedisMessagePublisher redisMessagePublisher;

    @InjectMocks
    private ActivityService activityService;

    @Test
    void publicRoomActivity_publishesToWorkspaceTopic() {
        Room publicRoom = Room.builder()
                .id("general")
                .name("General")
                .isPrivate(false)
                .isDirectMessage(false)
                .members(Set.of("u-1", "u-2"))
                .build();

        when(activityEventRepository.save(any(ActivityEvent.class))).thenAnswer(inv -> {
            ActivityEvent e = inv.getArgument(0);
            e.setId("act-1");
            return e;
        });

        ActivityEvent saved = activityService.recordRoomActivity("TEXT", "u-1", "Alice", publicRoom, "Hello everyone!");

        assertNotNull(saved);
        assertFalse(saved.isPrivateRoom());
        verify(redisMessagePublisher).publish(eq("syncstream:activity"), eq(saved));
    }

    @Test
    void privateRoomActivity_scopesRealTimeBroadcastToMembersOnly() {
        Room privateRoom = Room.builder()
                .id("priv-1")
                .name("secret-ops")
                .isPrivate(true)
                .isDirectMessage(false)
                .members(Set.of("u-1", "u-2"))
                .build();

        when(activityEventRepository.save(any(ActivityEvent.class))).thenAnswer(inv -> {
            ActivityEvent e = inv.getArgument(0);
            e.setId("act-2");
            return e;
        });

        ActivityEvent saved = activityService.recordRoomActivity("TEXT", "u-1", "Alice", privateRoom, "Top secret");

        assertNotNull(saved);
        assertTrue(saved.isPrivateRoom());
        verify(redisMessagePublisher, never()).publish(eq("syncstream:activity"), any());
        verify(redisMessagePublisher).publish(eq("syncstream:user:u-1:activity"), any(ActivityEvent.class));
        verify(redisMessagePublisher).publish(eq("syncstream:user:u-2:activity"), any(ActivityEvent.class));
    }
}
