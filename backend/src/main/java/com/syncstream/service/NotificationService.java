package com.syncstream.service;

import com.syncstream.model.Notification;
import com.syncstream.repository.NotificationRepository;
import com.syncstream.pubsub.RedisMessagePublisher;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;

@Service
/**
 * Service for generating and dispatching user notifications.
 */
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private RedisMessagePublisher redisMessagePublisher;

    @Autowired
    private WebPushService webPushService;

    @Autowired
    private ObjectMapper objectMapper;

    public Notification createNotification(String userId, String title, String message, String type, String referenceId, String senderAvatar) {
        Notification notification = Notification.builder()
                .userId(userId)
                .title(title)
                .message(message)
                .type(type)
                .referenceId(referenceId)
                .build();
        
        Notification saved = notificationRepository.save(notification);
        
        // Publish to user's personal STOMP queue via Redis
        redisMessagePublisher.publish("syncstream:user:" + userId + ":notifications", saved);
        
        // Trigger Web Push Notification
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "title", title,
                    "body", message,
                    "url", "/rooms/" + referenceId,
                    "avatar", senderAvatar != null ? senderAvatar : ""
            ));
            webPushService.sendPushNotification(userId, payload);
        } catch (Exception e) {
            // Log error but don't fail standard notification
        }
        
        return saved;
    }

    public List<Notification> getUnreadNotifications(String userId) {
        return notificationRepository.findByUserIdAndReadFalse(userId);
    }
    
    public List<Notification> getAllNotifications(String userId) {
        return notificationRepository.findByUserId(userId, Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    public void markAsRead(String notificationId) {
        notificationRepository.findById(notificationId).ifPresent(notification -> {
            notification.setRead(true);
            notificationRepository.save(notification);
        });
    }

    public boolean markAsReadForUser(String notificationId, String userId) {
        Notification notification = notificationRepository.findById(notificationId).orElse(null);
        if (notification == null) {
            return false;
        }
        if (!userId.equals(notification.getUserId())) {
            throw new SecurityException("Not authorized to update another user's notification");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
        return true;
    }
    
    public void markAllAsRead(String userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndReadFalse(userId);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }
}

