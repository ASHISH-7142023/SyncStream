package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.User;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.WebPushService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WebPushController.class)
@Import(SecurityConfig.class)
public class WebPushControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private WebPushService webPushService;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void subscribe_usesUserIdNotUsername() throws Exception {
        User currentUser = User.builder().id("mongo-id-1").username("ashish").build();

        mockMvc.perform(post("/api/push/subscribe")
                        .with(user(currentUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"endpoint\":\"https://push.example/ep1\",\"keys\":{\"p256dh\":\"k1\",\"auth\":\"a1\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("subscribed"));

        verify(webPushService).saveSubscription("mongo-id-1", "https://push.example/ep1", "k1", "a1");
    }

    @Test
    void unsubscribe_rejectsOtherUserEndpoint() throws Exception {
        User currentUser = User.builder().id("mongo-id-1").username("ashish").build();
        doThrow(new SecurityException("Not authorized to remove another user's push subscription"))
                .when(webPushService).removeSubscriptionForUser("mongo-id-1", "https://push.example/other");

        mockMvc.perform(post("/api/push/unsubscribe")
                        .with(user(currentUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"endpoint\":\"https://push.example/other\"}"))
                .andExpect(status().isForbidden());
    }
}
