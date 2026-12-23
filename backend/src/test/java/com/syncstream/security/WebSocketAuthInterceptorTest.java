package com.syncstream.security;

import com.syncstream.model.User;
import com.syncstream.service.RoomService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class WebSocketAuthInterceptorTest {

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private CustomUserDetailsService customUserDetailsService;

    @Mock
    private RoomService roomService;

    @InjectMocks
    private WebSocketAuthInterceptor interceptor;

    private User member;
    private UsernamePasswordAuthenticationToken auth;
    private MessageChannel channel;

    @BeforeEach
    void setUp() {
        member = User.builder().id("user-1").username("ashish").build();
        auth = new UsernamePasswordAuthenticationToken(member, null, Collections.emptyList());
        channel = mock(MessageChannel.class);
    }

    private Message<byte[]> buildSubscribeMessage(String destination, UsernamePasswordAuthenticationToken userAuth) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        accessor.setDestination(destination);
        if (userAuth != null) {
            accessor.setUser(userAuth);
        }
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }

    @Test
    void subscribe_rejectsUnauthenticatedUser() {
        Message<byte[]> msg = buildSubscribeMessage("/topic/rooms/room-1", null);
        assertThrows(MessagingException.class, () -> interceptor.preSend(msg, channel));
    }

    @Test
    void subscribe_rejectsNonMemberOnRoomTopics() {
        when(roomService.isMember("room-secret", "user-1")).thenReturn(false);

        assertThrows(MessagingException.class,
                () -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-secret", auth), channel));
        assertThrows(MessagingException.class,
                () -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-secret/webrtc", auth), channel));
        assertThrows(MessagingException.class,
                () -> interceptor.preSend(buildSubscribeMessage("/topic/room.room-secret.whiteboard", auth), channel));
    }

    @Test
    void subscribe_rejectsOtherUserNotifications() {
        assertThrows(MessagingException.class,
                () -> interceptor.preSend(buildSubscribeMessage("/topic/user/user-2/notifications", auth), channel));
    }

    @Test
    void subscribe_allowsAuthorizedTopics() {
        when(roomService.isMember("room-1", "user-1")).thenReturn(true);
        when(roomService.canJoinVoiceLounge("lounge-1", "user-1")).thenReturn(true);

        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/presence", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/voice-lounges", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/user/user-1/notifications", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-1", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-1/typing", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-1/reads", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/rooms/room-1/webrtc", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/room.room-1.whiteboard", auth), channel));
        assertDoesNotThrow(() -> interceptor.preSend(buildSubscribeMessage("/topic/voice-lounges/lounge-1/signal", auth), channel));
    }
}
