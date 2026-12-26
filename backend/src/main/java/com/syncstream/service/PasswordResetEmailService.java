package com.syncstream.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
/**
 * Dispatches password-reset codes over HTTPS (Resend API or custom webhook relay).
 */
public class PasswordResetEmailService {

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${app.email.resend-api-key:}")
    private String resendApiKey;

    @Value("${app.email.from:no-reply@syncstream.app}")
    private String fromAddress;

    @Value("${app.email.webhook-url:}")
    private String webhookUrl;

    @Value("${app.email.webhook-token:}")
    private String webhookToken;

    public PasswordResetEmailService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public boolean sendResetCode(String recipientEmail, String username, String code) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            return false;
        }

        String subject = "SyncStream Password Reset Code";
        String textBody = String.format(
                "Hello %s,\n\nYour SyncStream password reset code is: %s\nThis code expires in 15 minutes.\n\nIf you did not request this, you can safely ignore this message.",
                username, code
        );

        if (resendApiKey != null && !resendApiKey.isBlank()) {
            return sendViaResend(recipientEmail, subject, textBody);
        }

        if (webhookUrl != null && !webhookUrl.isBlank()) {
            return sendViaWebhook(recipientEmail, username, code, subject, textBody);
        }

        return false;
    }

    private boolean sendViaResend(String recipientEmail, String subject, String textBody) {
        try {
            Map<String, Object> payload = Map.of(
                    "from", fromAddress,
                    "to", List.of(recipientEmail),
                    "subject", subject,
                    "text", textBody
            );
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + resendApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return true;
            }
            log.warn("Resend email delivery returned HTTP {}", response.statusCode());
        } catch (Exception e) {
            log.error("Failed to send password reset email via Resend", e);
        }
        return false;
    }

    private boolean sendViaWebhook(String recipientEmail, String username, String code, String subject, String textBody) {
        try {
            Map<String, Object> payload = Map.of(
                    "to", recipientEmail,
                    "username", username,
                    "code", code,
                    "expiresInMinutes", 15,
                    "subject", subject,
                    "text", textBody
            );
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(webhookUrl))
                    .timeout(Duration.ofSeconds(8))
                    .header("Content-Type", "application/json");
            if (webhookToken != null && !webhookToken.isBlank()) {
                builder.header("Authorization", "Bearer " + webhookToken);
            }
            HttpResponse<String> response = httpClient.send(
                    builder.POST(HttpRequest.BodyPublishers.ofString(json)).build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return true;
            }
            log.warn("Password reset webhook returned HTTP {}", response.statusCode());
        } catch (Exception e) {
            log.error("Failed to send password reset code via webhook", e);
        }
        return false;
    }
}
