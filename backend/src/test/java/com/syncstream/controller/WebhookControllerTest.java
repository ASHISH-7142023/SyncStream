package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.model.Webhook;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.WebhookRepository;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.MessageService;
import com.syncstream.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WebhookController.class)
@Import(SecurityConfig.class)
public class WebhookControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private WebhookRepository webhookRepository;

    @MockBean
    private RoomRepository roomRepository;

    @MockBean
    private RoomService roomService;

    @MockBean
    private MessageService messageService;

    @MockBean
    private RedisMessagePublisher redisMessagePublisher;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void webhookEndpoints_rejectNonAuthorizedUser() throws Exception {
        User outsider = User.builder().id("outsider-1").username("outsider").build();
        Room room = Room.builder().id("room-1").name("devs").ownerId("owner-1").build();

        when(roomRepository.findById("room-1")).thenReturn(Optional.of(room));
        when(roomService.canManageWebhooks(room, "outsider-1")).thenReturn(false);

        mockMvc.perform(get("/api/rooms/room-1/webhooks").with(user(outsider)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/rooms/room-1/webhooks")
                        .with(user(outsider))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"CI Hook\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/rooms/room-1/webhooks/wh-1").with(user(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void webhookEndpoints_allowAdminOrManageWebhooksRole() throws Exception {
        User admin = User.builder().id("admin-1").username("admin").build();
        Room room = Room.builder().id("room-1").name("devs").ownerId("admin-1").build();
        Webhook webhook = Webhook.builder().id("wh-1").roomId("room-1").name("GitHub").token("tok-1").build();

        when(roomRepository.findById("room-1")).thenReturn(Optional.of(room));
        when(roomService.canManageWebhooks(room, "admin-1")).thenReturn(true);
        when(webhookRepository.findByRoomId("room-1")).thenReturn(List.of(webhook));
        when(webhookRepository.save(any(Webhook.class))).thenReturn(webhook);
        when(webhookRepository.findById("wh-1")).thenReturn(Optional.of(webhook));

        mockMvc.perform(get("/api/rooms/room-1/webhooks").with(user(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("GitHub"));

        mockMvc.perform(post("/api/rooms/room-1/webhooks")
                        .with(user(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"GitHub\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("tok-1"));

        mockMvc.perform(delete("/api/rooms/room-1/webhooks/wh-1").with(user(admin)))
                .andExpect(status().isNoContent());

        verify(webhookRepository).delete(webhook);
    }
}
