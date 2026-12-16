package com.syncstream.repository;

import com.syncstream.model.Notification;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

/**
 * MongoDB repository for storing user notifications.
 */
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByUserIdAndReadFalse(String userId);
    List<Notification> findByUserId(String userId, Sort sort);
    long countByUserIdAndType(String userId, String type);
}

