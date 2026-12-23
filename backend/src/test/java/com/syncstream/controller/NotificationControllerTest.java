package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.User;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NotificationController.class)
@Import(SecurityConfig.class)
public class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private NotificationService notificationService;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void markAsRead_rejectsOtherUsersNotification() throws Exception {
        User currentUser = User.builder().id("u-1").username("ashish").build();
        when(notificationService.markAsReadForUser("notif-other", "u-1"))
                .thenThrow(new SecurityException("Not authorized to update another user's notification"));

        mockMvc.perform(post("/api/notifications/notif-other/read").with(user(currentUser)))
                .andExpect(status().isForbidden());
    }

    @Test
    void markAsRead_allowsOwner() throws Exception {
        User currentUser = User.builder().id("u-1").username("ashish").build();
        when(notificationService.markAsReadForUser("notif-1", "u-1")).thenReturn(true);

        mockMvc.perform(post("/api/notifications/notif-1/read").with(user(currentUser)))
                .andExpect(status().isOk());
    }
}
