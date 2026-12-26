package com.syncstream.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
/**
 * Fixed-window IP rate limiter for authentication and upload endpoints with Redis + in-memory fallback.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int AUTH_LIMIT_PER_MINUTE = 20;
    private static final int UPLOAD_LIMIT_PER_MINUTE = 30;
    private static final long WINDOW_SECONDS = 60;

    @Value("${app.rate-limit.enabled:true}")
    private boolean enabled = true;

    @Autowired(required = false)
    private StringRedisTemplate stringRedisTemplate;

    private final Map<String, WindowCounter> localCounters = new ConcurrentHashMap<>();

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public void clearLocalCounters() {
        localCounters.clear();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (!enabled || !"POST".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        Integer limit = resolveLimitForPath(path);
        if (limit == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = extractClientIp(request);
        String bucket = path.startsWith("/api/files/") ? "upload" : "auth";
        String key = "syncstream:rl:" + bucket + ":" + clientIp;

        if (!allowRequest(key, limit)) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(WINDOW_SECONDS));
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Too many requests. Please try again shortly.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Integer resolveLimitForPath(String path) {
        if (path == null) {
            return null;
        }
        if ("/api/auth/login".equals(path)
                || "/api/auth/register".equals(path)
                || "/api/auth/forgot-password".equals(path)
                || "/api/auth/reset-password".equals(path)) {
            return AUTH_LIMIT_PER_MINUTE;
        }
        if ("/api/files/upload".equals(path)) {
            return UPLOAD_LIMIT_PER_MINUTE;
        }
        return null;
    }

    private boolean allowRequest(String key, int limit) {
        if (stringRedisTemplate != null) {
            try {
                Long count = stringRedisTemplate.opsForValue().increment(key);
                if (count != null) {
                    if (count == 1L) {
                        stringRedisTemplate.expire(key, Duration.ofSeconds(WINDOW_SECONDS));
                    }
                    return count <= limit;
                }
            } catch (Exception ignored) {
                // Fall back to in-memory limiter if Redis is temporarily unavailable
            }
        }

        long nowMillis = System.currentTimeMillis();
        long windowMillis = WINDOW_SECONDS * 1000L;
        WindowCounter counter = localCounters.compute(key, (k, existing) -> {
            if (existing == null || nowMillis - existing.windowStartMillis >= windowMillis) {
                return new WindowCounter(nowMillis);
            }
            return existing;
        });
        if (localCounters.size() > 10_000) {
            localCounters.entrySet().removeIf(e -> nowMillis - e.getValue().windowStartMillis >= windowMillis);
        }
        return counter.count.incrementAndGet() <= limit;
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private static final class WindowCounter {
        final long windowStartMillis;
        final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long windowStartMillis) {
            this.windowStartMillis = windowStartMillis;
        }
    }
}
