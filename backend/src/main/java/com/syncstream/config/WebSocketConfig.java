package com.syncstream.config;

import com.syncstream.security.WebSocketAuthInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSocketMessageBroker
/**
 * STOMP over WebSocket configuration and endpoint registration.
 */
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Autowired
    private WebSocketAuthInterceptor authInterceptor;

    @Autowired(required = false)
    private Environment environment;

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Use local memory broker for broadcasting to local clients
        config.enableSimpleBroker("/topic");
        // Prefix for client-to-server mappings (e.g. /app/rooms/{roomId}/message)
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        boolean isProd = environment != null && Arrays.asList(environment.getActiveProfiles()).contains("prod");
        List<String> origins = new ArrayList<>();
        if (allowedOrigins != null && !allowedOrigins.isBlank()) {
            for (String origin : allowedOrigins.split(",")) {
                String trimmed = origin.trim();
                if (!trimmed.isEmpty()) {
                    origins.add(trimmed);
                }
            }
        }
        if (!isProd && !origins.contains("http://localhost:5173")) {
            origins.add("http://localhost:5173");
        }
        String[] secureOrigins = origins.toArray(new String[0]);

        registry.addEndpoint("/ws")
                .setAllowedOrigins(secureOrigins);
        
        // Also support SockJS fallback if needed
        registry.addEndpoint("/ws")
                .setAllowedOrigins(secureOrigins)
                .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        // Add authentication interceptor to process JWT during STOMP CONNECT
        registration.interceptors(authInterceptor);
    }
}

