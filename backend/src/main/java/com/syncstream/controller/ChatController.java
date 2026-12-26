package com.syncstream.controller;

import com.syncstream.dto.ChatMessageRequest;
import com.syncstream.dto.VoiceLoungeEventDto;
import com.syncstream.dto.WebRtcSignalDto;
import com.syncstream.dto.ReadReceiptDto;
import com.syncstream.model.Message;
import com.syncstream.model.MessageType;
import com.syncstream.model.User;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.service.MessageService;
import com.syncstream.service.PresenceService;
import com.syncstream.service.ReadReceiptService;
import com.syncstream.service.RoomService;
import com.syncstream.service.VoiceLoungeService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;

@Controller
@Slf4j
/**
 * WebSocket controller for real-time messaging and signaling.
 */
public class ChatController {

    @Autowired
    private MessageService messageService;

    @Autowired
    private RoomService roomService;

    @Autowired
    private ReadReceiptService readReceiptService;

    @Autowired
    private PresenceService presenceService;

    @Autowired
    private RedisMessagePublisher redisMessagePublisher;

    @Autowired
    private VoiceLoungeService voiceLoungeService;

    @Autowired(required = false)
    private com.syncstream.service.ActivityService activityService;

    @MessageMapping("/rooms/{roomId}/message")
    public void handleRoomMessage(
            @DestinationVariable String roomId,
            @Payload ChatMessageRequest request,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            log.warn("Unauthorized message attempt in room: {}", roomId);
            return;
        }

        // Authorize: check membership, mute status, admin-only, READ_ONLY role, and slow mode
        if (!roomService.canSendMessages(roomId, user.getId())) {
            log.warn("User {} is not authorized to send messages to room {}", user.getUsername(), roomId);
            return;
        }
        com.syncstream.model.Room room = roomService.getRoomById(roomId).orElse(null);
        if (room != null && room.getSlowModeSeconds() > 0 && !roomService.isModerator(room, user.getId())) {
            if (!messageService.consumeSlowModeToken(roomId, user.getId(), room.getSlowModeSeconds())) {
                log.debug("Slow mode blocked message from {} in room {}", user.getUsername(), roomId);
                return;
            }
        }

        // Persist message to MongoDB
        Message savedMessage = messageService.saveMessage(
                roomId,
                user.getId(),
                request
        );

        if (savedMessage != null) {
            // Include clientMessageId if needed, but here we just broadcast
            redisMessagePublisher.publish("syncstream:room:" + roomId, savedMessage);
        }
    }

    @MessageMapping("/rooms/{roomId}/reactions")
    public void handleReaction(
            @DestinationVariable String roomId,
            @Payload Map<String, Object> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = (String) payload.get("messageId");
        String emoji = (String) payload.get("emoji");
        Boolean active = (Boolean) payload.get("active");

        if (messageId == null || emoji == null || active == null) {
            return;
        }

        try {
            Message updatedMessage = messageService.toggleReactionInRoom(roomId, messageId, emoji, user.getUsername());
            redisMessagePublisher.publish("syncstream:room:" + roomId, updatedMessage);
        } catch (Exception e) {
            log.error("Failed to toggle reaction", e);
        }
    }

    @MessageMapping("/rooms/{roomId}/message/edit")
    public void handleMessageEdit(
            @DestinationVariable String roomId,
            @Payload Map<String, String> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = payload.get("messageId");
        String content = payload.get("content");

        if (messageId == null || content == null) {
            return;
        }

        try {
            Message updatedMessage = messageService.editMessageInRoom(roomId, messageId, content, user.getId());
            redisMessagePublisher.publish("syncstream:room:" + roomId, updatedMessage);
        } catch (Exception e) {
            log.error("Failed to edit message", e);
        }
    }

    @MessageMapping("/rooms/{roomId}/message/delete")
    public void handleMessageDelete(
            @DestinationVariable String roomId,
            @Payload Map<String, String> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = payload.get("messageId");

        if (messageId == null) {
            return;
        }

        try {
            Message updatedMessage = messageService.deleteMessageInRoom(roomId, messageId, user.getId());
            redisMessagePublisher.publish("syncstream:room:" + roomId, updatedMessage);
        } catch (Exception e) {
            log.error("Failed to delete message", e);
        }
    }

    @MessageMapping("/rooms/{roomId}/typing")
    public void handleTypingEvent(
            @DestinationVariable String roomId,
            @Payload Map<String, Object> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            return;
        }

        if (!roomService.isMember(roomId, user.getId())) {
            return;
        }

        Boolean isTyping = (Boolean) payload.get("isTyping");
        if (isTyping == null) {
            return;
        }

        Map<String, Object> typingEvent = new HashMap<>();
        typingEvent.put("roomId", roomId);
        typingEvent.put("userId", user.getId());
        typingEvent.put("username", user.getUsername());
        typingEvent.put("isTyping", isTyping);

        // Publish typing status to Redis
        redisMessagePublisher.publish("syncstream:typing:" + roomId, typingEvent);
    }

    @MessageMapping("/rooms/{roomId}/webrtc")
    public void handleWebRtcSignal(
            @DestinationVariable String roomId,
            @Payload WebRtcSignalDto signal,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        signal.setRoomId(roomId);
        signal.setSenderId(user.getId());
        signal.setSenderUsername(user.getUsername());
        
        // Broadcast the WebRTC signal via Redis PubSub
        redisMessagePublisher.publish("syncstream:webrtc:" + roomId, signal);
    }

    @MessageMapping("/rooms/{roomId}/read")
    public void handleReadReceipt(
            @DestinationVariable String roomId,
            @Payload Map<String, String> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = payload.get("messageId");
        if (messageId == null) {
            return;
        }

        ReadReceiptDto receipt = readReceiptService.updateReadReceipt(
                roomId, user.getId(), user.getUsername(), messageId);
        
        redisMessagePublisher.publish("syncstream:read_receipts:" + roomId, receipt);
    }

    @MessageMapping("/rooms/{roomId}/polls/vote")
    public void handlePollVote(
            @DestinationVariable String roomId,
            @Payload Map<String, Object> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = (String) payload.get("messageId");
        Integer optionIndex = (Integer) payload.get("optionIndex");

        if (messageId == null || optionIndex == null) {
            return;
        }

        try {
            Message updatedMessage = messageService.votePollInRoom(roomId, messageId, optionIndex, user.getId());
            redisMessagePublisher.publish("syncstream:room:" + roomId, updatedMessage);
        } catch (Exception e) {
            log.error("Failed to vote on poll", e);
        }
    }

    @MessageMapping("/rooms/{roomId}/game/move")
    public void handleGameMove(
            @DestinationVariable String roomId,
            @Payload Map<String, Object> payload,
            Principal principal) {
        
        User user = getUserFromPrincipal(principal);
        if (user == null || !roomService.isMember(roomId, user.getId())) {
            return;
        }

        String messageId = (String) payload.get("messageId");
        Integer cellIndex = (Integer) payload.get("cellIndex"); // For Tic-Tac-Toe
        Boolean vsBot = Boolean.TRUE.equals(payload.get("vsBot"));

        if (messageId == null || cellIndex == null) {
            return;
        }

        try {
            Message updatedMessage = messageService.processGameMoveInRoom(roomId, messageId, cellIndex, user.getId(), user.getUsername(), vsBot);
            redisMessagePublisher.publish("syncstream:room:" + roomId, updatedMessage);
        } catch (Exception e) {
            log.error("Failed to process game move", e);
        }
    }

    @MessageMapping("/presence/heartbeat")
    public void handlePresenceHeartbeat(Principal principal) {
        User user = getUserFromPrincipal(principal);
        if (user != null) {
            presenceService.heartbeat(user.getId());
        }
    }

    @MessageMapping("/voice-lounges/{roomId}/join")
    public void handleVoiceLoungeJoin(
            @DestinationVariable String roomId,
            @Payload(required = false) Map<String, Object> payload,
            Principal principal) {
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            return;
        }
        if (!roomService.canJoinVoiceLounge(roomId, user.getId()) && !roomService.isMember(roomId, user.getId())) {
            return;
        }

        boolean muted = payload != null && Boolean.TRUE.equals(payload.get("muted"));
        boolean deafened = payload != null && Boolean.TRUE.equals(payload.get("deafened"));
        boolean pttActive = payload != null && Boolean.TRUE.equals(payload.get("pttActive"));

        for (VoiceLoungeEventDto event : voiceLoungeService.joinLounge(roomId, user, muted, deafened, pttActive)) {
            redisMessagePublisher.publish("syncstream:voice_lounge", event);
        }

        if (activityService != null) {
            roomService.getRoomById(roomId).ifPresent(room -> activityService.recordRoomActivity(
                    "VOICE_JOIN",
                    user.getId(),
                    user.getUsername(),
                    room,
                    "Joined voice lounge #" + room.getName()
            ));
        }
    }

    @MessageMapping("/voice-lounges/{roomId}/leave")
    public void handleVoiceLoungeLeave(
            @DestinationVariable String roomId,
            Principal principal) {
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            return;
        }
        VoiceLoungeEventDto event = voiceLoungeService.leaveLounge(roomId, user.getId());
        redisMessagePublisher.publish("syncstream:voice_lounge", event);
    }

    @MessageMapping("/voice-lounges/{roomId}/state")
    public void handleVoiceLoungeState(
            @DestinationVariable String roomId,
            @Payload Map<String, Object> payload,
            Principal principal) {
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            return;
        }
        Boolean muted = payload.containsKey("muted") ? Boolean.TRUE.equals(payload.get("muted")) : null;
        Boolean deafened = payload.containsKey("deafened") ? Boolean.TRUE.equals(payload.get("deafened")) : null;
        Boolean speaking = payload.containsKey("speaking") ? Boolean.TRUE.equals(payload.get("speaking")) : null;
        Boolean pttActive = payload.containsKey("pttActive") ? Boolean.TRUE.equals(payload.get("pttActive")) : null;

        VoiceLoungeEventDto event = voiceLoungeService.updateParticipantState(
                roomId, user.getId(), muted, deafened, speaking, pttActive);
        redisMessagePublisher.publish("syncstream:voice_lounge", event);
    }

    @MessageMapping("/voice-lounges/{roomId}/signal")
    public void handleVoiceLoungeSignal(
            @DestinationVariable String roomId,
            @Payload WebRtcSignalDto signal,
            Principal principal) {
        User user = getUserFromPrincipal(principal);
        if (user == null) {
            return;
        }
        if (!roomService.canJoinVoiceLounge(roomId, user.getId()) && !roomService.isMember(roomId, user.getId())) {
            return;
        }
        signal.setRoomId(roomId);
        signal.setSenderId(user.getId());
        signal.setSenderUsername(user.getUsername());
        redisMessagePublisher.publish("syncstream:voice_signal:" + roomId, signal);
    }

    private User getUserFromPrincipal(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken) {
            return (User) ((UsernamePasswordAuthenticationToken) principal).getPrincipal();
        }
        return null;
    }
}

