package com.syncstream.controller;

import com.syncstream.dto.ChatMessageRequest;
import com.syncstream.model.Message;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.model.Webhook;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.WebhookRepository;
import com.syncstream.service.MessageService;
import com.syncstream.service.RoomService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class WebhookController {

    @Autowired
    private WebhookRepository webhookRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private RoomService roomService;

    @Autowired
    private MessageService messageService;

    @Autowired
    private RedisMessagePublisher redisMessagePublisher;

    // --- Webhook Management (Requires Room Admin or MANAGE_WEBHOOKS) ---

    @GetMapping("/rooms/{roomId}/webhooks")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getWebhooks(@PathVariable String roomId, @AuthenticationPrincipal User currentUser) {
        Optional<Room> roomOpt = roomRepository.findById(roomId);
        if (roomOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        if (currentUser == null || !roomService.canManageWebhooks(roomOpt.get(), currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You do not have permission to view webhooks for this room"));
        }
        return ResponseEntity.ok(webhookRepository.findByRoomId(roomId));
    }

    @PostMapping("/rooms/{roomId}/webhooks")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> createWebhook(@PathVariable String roomId, @RequestBody Map<String, String> request, @AuthenticationPrincipal User currentUser) {
        Optional<Room> roomOpt = roomRepository.findById(roomId);
        if (roomOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        if (currentUser == null || !roomService.canManageWebhooks(roomOpt.get(), currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You do not have permission to create webhooks in this room"));
        }

        String name = request.getOrDefault("name", "Incoming Webhook").trim();
        if (name.isEmpty()) {
            name = "Incoming Webhook";
        }

        Webhook webhook = Webhook.builder()
                .roomId(roomId)
                .name(name)
                .token(UUID.randomUUID().toString())
                .creatorId(currentUser.getId())
                .createdAt(Instant.now())
                .build();

        Webhook saved = webhookRepository.save(webhook);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/rooms/{roomId}/webhooks/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> deleteWebhook(@PathVariable String roomId, @PathVariable String id, @AuthenticationPrincipal User currentUser) {
        Optional<Room> roomOpt = roomRepository.findById(roomId);
        if (roomOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        if (currentUser == null || !roomService.canManageWebhooks(roomOpt.get(), currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You do not have permission to delete webhooks in this room"));
        }

        Optional<Webhook> webhookOpt = webhookRepository.findById(id);
        if (webhookOpt.isEmpty() || !webhookOpt.get().getRoomId().equals(roomId)) {
            return ResponseEntity.notFound().build();
        }
        webhookRepository.delete(webhookOpt.get());
        return ResponseEntity.noContent().build();
    }

    // --- Public Webhook Payload Receiver (No Authentication) ---

    @PostMapping("/webhooks/{token}")
    public ResponseEntity<?> receiveWebhookPayload(@PathVariable String token, @RequestBody Map<String, Object> payload) {
        return webhookRepository.findByToken(token).map(webhook -> {
            String roomId = webhook.getRoomId();
            
            // Basic generic payload parser. 
            // In a real scenario, this would detect GitHub/Jira payloads based on headers.
            String messageContent = "Received webhook payload from " + webhook.getName();
            
            if (payload.containsKey("content")) {
                messageContent = payload.get("content").toString();
            } else if (payload.containsKey("action")) {
                // e.g. GitHub Issues payload
                messageContent = "Action: " + payload.get("action");
            }
            
            // Format as a bot message. Since we need a senderId, we can use the Webhook's ID or creatorId.
            // Using creatorId so the system accepts it, or a special "SYSTEM" user.
            // Let's use the webhook's ID as the senderId for now, but prefix the content to show it's a bot.
            
            ChatMessageRequest messageRequest = new ChatMessageRequest();
            messageRequest.setContent("🤖 [" + webhook.getName() + "]: " + messageContent);
            
            Message savedMessage = messageService.saveMessage(roomId, webhook.getCreatorId(), messageRequest);
            if (savedMessage != null) {
                redisMessagePublisher.publish("syncstream:room:" + roomId, savedMessage);
            }
            
            return ResponseEntity.ok().build();
        }).orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }
}
