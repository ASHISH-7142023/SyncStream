package com.syncstream.security;

import com.syncstream.model.User;
import com.syncstream.service.RoomService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.security.Principal;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
/**
 * Validates JWT tokens on STOMP CONNECT and enforces room/user authorization on SUBSCRIBE frames.
 */
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final Pattern ROOM_TOPIC_PATTERN = Pattern.compile("^/topic/rooms/([^/]+)(?:/(?:typing|reads|webrtc))?$");
    private static final Pattern WHITEBOARD_TOPIC_PATTERN = Pattern.compile("^/topic/room\\.([^/.]+)\\.whiteboard$");
    private static final Pattern VOICE_SIGNAL_TOPIC_PATTERN = Pattern.compile("^/topic/voice-lounges/([^/]+)/signal$");
    private static final Pattern USER_NOTIF_TOPIC_PATTERN = Pattern.compile("^/topic/user/([^/]+)/(?:notifications|activity)$");

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    @Autowired
    private RoomService roomService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            List<String> authorization = accessor.getNativeHeader("Authorization");
            if (authorization != null && !authorization.isEmpty()) {
                String bearerToken = authorization.get(0);
                if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
                    String jwt = bearerToken.substring(7);
                    if (tokenProvider.validateToken(jwt)) {
                        String username = tokenProvider.getUsernameFromJWT(jwt);
                        UserDetails userDetails = customUserDetailsService.loadUserByUsername(username);
                        
                        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                                userDetails, null, userDetails.getAuthorities());
                        
                        accessor.setUser(authentication);
                    }
                }
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            authorizeSubscription(accessor.getUser(), accessor.getDestination());
        } else if (StompCommand.SEND.equals(accessor.getCommand())) {
            if (extractUser(accessor.getUser()) == null) {
                throw new MessagingException("Authentication required to send STOMP messages");
            }
        }
        return message;
    }

    private void authorizeSubscription(Principal principal, String destination) {
        User user = extractUser(principal);
        if (user == null) {
            throw new MessagingException("Authentication required to subscribe");
        }
        if (!StringUtils.hasText(destination)) {
            throw new MessagingException("Subscription destination is required");
        }

        if ("/topic/presence".equals(destination)
                || "/topic/voice-lounges".equals(destination)
                || "/topic/activity".equals(destination)) {
            return;
        }

        Matcher userNotifMatcher = USER_NOTIF_TOPIC_PATTERN.matcher(destination);
        if (userNotifMatcher.matches()) {
            String targetUserId = userNotifMatcher.group(1);
            if (!user.getId().equals(targetUserId)) {
                throw new MessagingException("Not authorized to subscribe to another user's notifications");
            }
            return;
        }

        Matcher roomMatcher = ROOM_TOPIC_PATTERN.matcher(destination);
        if (roomMatcher.matches()) {
            String roomId = roomMatcher.group(1);
            if (!roomService.isMember(roomId, user.getId())) {
                throw new MessagingException("Not authorized to subscribe to room " + roomId);
            }
            return;
        }

        Matcher whiteboardMatcher = WHITEBOARD_TOPIC_PATTERN.matcher(destination);
        if (whiteboardMatcher.matches()) {
            String roomId = whiteboardMatcher.group(1);
            if (!roomService.isMember(roomId, user.getId())) {
                throw new MessagingException("Not authorized to subscribe to whiteboard " + roomId);
            }
            return;
        }

        Matcher voiceSignalMatcher = VOICE_SIGNAL_TOPIC_PATTERN.matcher(destination);
        if (voiceSignalMatcher.matches()) {
            String roomId = voiceSignalMatcher.group(1);
            if (!roomService.canJoinVoiceLounge(roomId, user.getId())
                    && !roomService.isMember(roomId, user.getId())) {
                throw new MessagingException("Not authorized to subscribe to voice lounge signal " + roomId);
            }
            return;
        }

        throw new MessagingException("Unsupported or unauthorized STOMP subscription destination: " + destination);
    }

    private User extractUser(Principal principal) {
        if (principal instanceof Authentication auth && auth.getPrincipal() instanceof User user) {
            return user;
        }
        return null;
    }
}

