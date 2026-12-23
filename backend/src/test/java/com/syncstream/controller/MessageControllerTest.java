package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.Message;
import com.syncstream.model.User;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.MessageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(MessageController.class)
@Import(SecurityConfig.class)
public class MessageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MessageService messageService;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void toggleReaction_rejectsNonMember() throws Exception {
        User outsider = User.builder().id("outsider-1").username("outsider").build();
        when(messageService.toggleReactionForMember("msg-1", "🔥", "outsider-1", "outsider"))
                .thenThrow(new SecurityException("You must be a member of the room to react to this message"));

        mockMvc.perform(post("/api/messages/msg-1/reactions")
                        .with(user(outsider))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"emoji\":\"🔥\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void toggleReaction_allowsMemberWithUsername() throws Exception {
        User member = User.builder().id("user-1").username("ashish").build();
        Message updated = Message.builder()
                .id("msg-1")
                .roomId("room-1")
                .reactions(Map.of("🔥", List.of("ashish")))
                .build();

        when(messageService.toggleReactionForMember("msg-1", "🔥", "user-1", "ashish"))
                .thenReturn(updated);

        mockMvc.perform(post("/api/messages/msg-1/reactions")
                        .with(user(member))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"emoji\":\"🔥\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reactions['🔥'][0]").value("ashish"));
    }
}
