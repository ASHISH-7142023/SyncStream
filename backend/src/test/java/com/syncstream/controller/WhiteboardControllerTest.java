package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.User;
import com.syncstream.model.WhiteboardAction;
import com.syncstream.model.WhiteboardSession;
import com.syncstream.repository.UserRepository;
import com.syncstream.repository.WhiteboardSessionRepository;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WhiteboardController.class)
@Import(SecurityConfig.class)
public class WhiteboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private WhiteboardController whiteboardController;

    @MockBean
    private SimpMessagingTemplate messagingTemplate;

    @MockBean
    private WhiteboardSessionRepository whiteboardSessionRepository;

    @MockBean
    private MongoTemplate mongoTemplate;

    @MockBean
    private RoomService roomService;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void getWhiteboardSession_rejectsNonMember() throws Exception {
        User outsider = User.builder().id("user-outsider").username("outsider").build();
        when(roomService.isMember("room-1", "user-outsider")).thenReturn(false);

        mockMvc.perform(get("/api/rooms/room-1/whiteboard").with(user(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void getWhiteboardSession_allowsMember() throws Exception {
        User member = User.builder().id("user-1").username("ashish").build();
        WhiteboardAction stroke = new WhiteboardAction();
        stroke.setType("DRAW");
        stroke.setColor("#ffffff");
        WhiteboardSession session = WhiteboardSession.builder()
                .roomId("room-1")
                .strokes(List.of(stroke))
                .build();

        when(roomService.isMember("room-1", "user-1")).thenReturn(true);
        when(whiteboardSessionRepository.findByRoomId("room-1")).thenReturn(Optional.of(session));

        mockMvc.perform(get("/api/rooms/room-1/whiteboard").with(user(member)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].type").value("DRAW"))
                .andExpect(jsonPath("$[0].color").value("#ffffff"));
    }

    @Test
    void handleWhiteboardAction_usesAtomicUpsertForMembers() {
        User member = User.builder().id("user-1").username("ashish").build();
        WhiteboardAction stroke = new WhiteboardAction();
        stroke.setType("DRAW");
        stroke.setColor("#a78bfa");

        when(userRepository.findByUsername("ashish")).thenReturn(Optional.of(member));
        when(roomService.isMember("room-1", "user-1")).thenReturn(true);

        whiteboardController.handleWhiteboardAction(
                "room-1",
                stroke,
                new UsernamePasswordAuthenticationToken("ashish", null));

        verify(messagingTemplate).convertAndSend("/topic/room.room-1.whiteboard", stroke);
        verify(mongoTemplate).upsert(any(Query.class), any(Update.class), eq(WhiteboardSession.class));
        verify(whiteboardSessionRepository, never()).save(any());
    }
}
