package com.syncstream.pubsub;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
@Slf4j
/**
 * Publishes STOMP messages to Redis for multi-instance scaling.
 */
public class RedisMessagePublisher {

    @Autowired
    private StringRedisTemplate stringRedisTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    public void publish(String topic, Object message) {
        try {
            String jsonMessage = objectMapper.writeValueAsString(message);
            stringRedisTemplate.convertAndSend(topic, jsonMessage);
            log.info("Published message to Redis topic: {}", topic);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize message for Redis Pub/Sub", e);
        }
    }
}

