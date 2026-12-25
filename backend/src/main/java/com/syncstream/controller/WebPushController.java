package com.syncstream.controller;

import com.syncstream.model.User;
import com.syncstream.service.WebPushService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/push")
public class WebPushController {

    @Autowired
    private WebPushService webPushService;

    @GetMapping("/public-key")
    public ResponseEntity<Map<String, String>> getPublicKey() {
        return ResponseEntity.ok(Map.of("publicKey", webPushService.getPublicKey()));
    }

    @PostMapping("/subscribe")
    public ResponseEntity<?> subscribe(@RequestBody Map<String, Object> subscription, @AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        String endpoint = (String) subscription.get("endpoint");
        Map<String, String> keys = (Map<String, String>) subscription.get("keys");
        String p256dh = keys != null ? keys.get("p256dh") : null;
        String authKey = keys != null ? keys.get("auth") : null;
        
        if (endpoint != null && p256dh != null && authKey != null) {
            webPushService.saveSubscription(user.getId(), endpoint, p256dh, authKey);
            return ResponseEntity.ok(Map.of("status", "subscribed"));
        }
        return ResponseEntity.badRequest().body("Invalid subscription object");
    }

    @PostMapping("/unsubscribe")
    public ResponseEntity<?> unsubscribe(@RequestBody Map<String, String> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String endpoint = request.get("endpoint");
        if (endpoint != null) {
            try {
                webPushService.removeSubscriptionForUser(user.getId(), endpoint);
            } catch (SecurityException e) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
            }
        }
        return ResponseEntity.ok(Map.of("status", "unsubscribed"));
    }
}
