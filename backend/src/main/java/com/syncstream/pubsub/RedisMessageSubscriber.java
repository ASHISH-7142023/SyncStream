package com.syncstream.pubsub;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.syncstream.dto.UserPresenceDto;
import com.syncstream.dto.VoiceLoungeEventDto;
import com.syncstream.dto.WebRtcSignalDto;
import com.syncstream.dto.ReadReceiptDto;
import com.syncstream.model.ActivityEvent;
import com.syncstream.model.Message;
import com.syncstream.model.Notification;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Map;

@Service
@Slf4j
/**
 * Listens to Redis channels and forwards messages to local WebSockets.
 */
public class RedisMessageSubscriber {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private String unwrapJson(String message) throws IOException {
        if (message != null && message.startsWith("\"")) {
            return objectMapper.readValue(message, String.class);
        }
        return message;
    }

    public void handleRoomMessage(String message) {
        log.info("Received room message from Redis Pub/Sub: {}", message);
        try {
            Message chatMessage = objectMapper.readValue(unwrapJson(message), Message.class);
            // Broadcast to STOMP clients subscribed to /topic/rooms/{roomId}
            messagingTemplate.convertAndSend("/topic/rooms/" + chatMessage.getRoomId(), chatMessage);
        } catch (IOException e) {
            log.error("Failed to deserialize room message", e);
        }
    }

    public void handleTypingMessage(String message) {
        log.info("Received typing message from Redis Pub/Sub: {}", message);
        try {
            Map<?, ?> typingMap = objectMapper.readValue(unwrapJson(message), Map.class);
            String roomId = (String) typingMap.get("roomId");
            messagingTemplate.convertAndSend("/topic/rooms/" + roomId + "/typing", typingMap);
        } catch (IOException e) {
            log.error("Failed to deserialize typing message", e);
        }
    }

    public void handlePresenceMessage(String message) {
        log.info("Received presence message from Redis Pub/Sub: {}", message);
        try {
            UserPresenceDto presenceDto = objectMapper.readValue(unwrapJson(message), UserPresenceDto.class);
            // Broadcast to global presence topic
            messagingTemplate.convertAndSend("/topic/presence", presenceDto);
        } catch (IOException e) {
            log.error("Failed to deserialize presence message", e);
        }
    }

    public void handleWebRtcMessage(String message) {
        log.info("Received WebRTC message from Redis Pub/Sub: {}", message);
        try {
            WebRtcSignalDto signalDto = objectMapper.readValue(unwrapJson(message), WebRtcSignalDto.class);
            if (signalDto.getRoomId() != null) {
                messagingTemplate.convertAndSend("/topic/rooms/" + signalDto.getRoomId() + "/webrtc", signalDto);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize WebRTC message", e);
        }
    }

    public void handleNotificationMessage(String message) {
        log.info("Received notification message from Redis Pub/Sub: {}", message);
        try {
            Notification notification = objectMapper.readValue(unwrapJson(message), Notification.class);
            // Broadcast to STOMP client subscribed to /topic/user/{userId}/notifications
            messagingTemplate.convertAndSend("/topic/user/" + notification.getUserId() + "/notifications", notification);
        } catch (IOException e) {
            log.error("Failed to deserialize notification message", e);
        }
    }

    public void handleReadReceiptMessage(String message) {
        log.info("Received read receipt from Redis Pub/Sub: {}", message);
        try {
            ReadReceiptDto receiptDto = objectMapper.readValue(unwrapJson(message), ReadReceiptDto.class);
            if (receiptDto.getRoomId() != null) {
                messagingTemplate.convertAndSend("/topic/rooms/" + receiptDto.getRoomId() + "/reads", receiptDto);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize read receipt message", e);
        }
    }

    public void handleVoiceLoungeMessage(String message) {
        log.info("Received voice lounge update from Redis Pub/Sub: {}", message);
        try {
            VoiceLoungeEventDto event = objectMapper.readValue(unwrapJson(message), VoiceLoungeEventDto.class);
            if (event.getRoomId() != null) {
                messagingTemplate.convertAndSend("/topic/voice-lounges", event);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize voice lounge message", e);
        }
    }

    public void handleVoiceSignalMessage(String message) {
        log.info("Received voice lounge WebRTC signal from Redis Pub/Sub: {}", message);
        try {
            WebRtcSignalDto signalDto = objectMapper.readValue(unwrapJson(message), WebRtcSignalDto.class);
            if (signalDto.getRoomId() != null) {
                messagingTemplate.convertAndSend("/topic/voice-lounges/" + signalDto.getRoomId() + "/signal", signalDto);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize voice lounge WebRTC signal", e);
        }
    }

    public void handleActivityMessage(String message) {
        try {
            ActivityEvent event = objectMapper.readValue(unwrapJson(message), ActivityEvent.class);
            if (!event.isPrivateRoom()) {
                messagingTemplate.convertAndSend("/topic/activity", event);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize workspace activity message", e);
        }
    }

    public void handleUserActivityMessage(String message) {
        try {
            ActivityEvent event = objectMapper.readValue(unwrapJson(message), ActivityEvent.class);
            if (event.getTargetUserId() != null) {
                messagingTemplate.convertAndSend("/topic/user/" + event.getTargetUserId() + "/activity", event);
            }
        } catch (IOException e) {
            log.error("Failed to deserialize user-scoped activity message", e);
        }
    }
}

