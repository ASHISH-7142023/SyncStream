package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.Message;
import com.syncstream.model.Room;
import com.syncstream.model.User;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.NotificationRepository;
import com.syncstream.repository.RoomRepository;
import com.syncstream.repository.UserRepository;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.PresenceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.test.web.servlet.MockMvc;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import(SecurityConfig.class)
public class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private PresenceService presenceService;

    @MockBean
    private MessageRepository messageRepository;

    @MockBean
    private RoomRepository roomRepository;

    @MockBean
    private NotificationRepository notificationRepository;

    @MockBean
    private MongoTemplate mongoTemplate;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    @SuppressWarnings("unchecked")
    void getMyStats_usesScopedAggregationAndRealBookmarks() throws Exception {
        User currentUser = User.builder()
                .id("u-1")
                .username("ashish")
                .bookmarkedMessageIds(new HashSet<>(Set.of("m-1", "m-2")))
                .build();
        Room room = Room.builder().id("room-1").name("General").members(Set.of("u-1")).build();

        when(roomRepository.findByMembersContaining("u-1")).thenReturn(List.of(room));
        when(messageRepository.countBySenderId("u-1")).thenReturn(12L);
        when(messageRepository.countBySenderIdAndParentIdIsNotNull("u-1")).thenReturn(3L);
        when(notificationRepository.countByUserIdAndType("u-1", "MENTION")).thenReturn(4L);
        when(userRepository.findById("u-1")).thenReturn(Optional.of(currentUser));

        AggregationResults<Map> aggResults = mock(AggregationResults.class);
        when(aggResults.getUniqueMappedResult()).thenReturn(Map.of("total", 7L));
        when(mongoTemplate.aggregate(any(Aggregation.class), eq(Message.class), eq(Map.class)))
                .thenReturn(aggResults);

        mockMvc.perform(get("/api/users/me/stats").with(user(currentUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roomsCount").value(1))
                .andExpect(jsonPath("$.messagesCount").value(12))
                .andExpect(jsonPath("$.threadsCount").value(3))
                .andExpect(jsonPath("$.mentionsCount").value(4))
                .andExpect(jsonPath("$.reactionsCount").value(7))
                .andExpect(jsonPath("$.bookmarksCount").value(2));
    }

    @Test
    void toggleBookmark_togglesForRoomMemberAndRejectsNonMember() throws Exception {
        User member = User.builder().id("u-1").username("ashish").bookmarkedMessageIds(new HashSet<>()).build();
        Message msg = Message.builder().id("m-1").roomId("room-1").build();
        Room room = Room.builder().id("room-1").members(Set.of("u-1")).build();

        when(messageRepository.findById("m-1")).thenReturn(Optional.of(msg));
        when(roomRepository.findById("room-1")).thenReturn(Optional.of(room));
        when(userRepository.findById("u-1")).thenReturn(Optional.of(member));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(post("/api/users/me/bookmarks/m-1").with(user(member)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(true))
                .andExpect(jsonPath("$.bookmarksCount").value(1));

        Room otherRoom = Room.builder().id("room-2").members(Set.of("u-99")).build();
        Message otherMsg = Message.builder().id("m-2").roomId("room-2").build();
        when(messageRepository.findById("m-2")).thenReturn(Optional.of(otherMsg));
        when(roomRepository.findById("room-2")).thenReturn(Optional.of(otherRoom));

        mockMvc.perform(post("/api/users/me/bookmarks/m-2").with(user(member)))
                .andExpect(status().isForbidden());
    }

    @Test
    void getWorkspaceSummary_returnsRealCounts() throws Exception {
        User currentUser = User.builder().id("u-1").username("ashish").build();
        Room room = Room.builder().id("room-1").name("General").members(Set.of("u-1")).build();

        when(roomRepository.findByMembersContaining("u-1")).thenReturn(List.of(room));
        when(mongoTemplate.count(any(Query.class), eq(Message.class))).thenReturn(15L, 4L);

        mockMvc.perform(get("/api/users/me/workspace-summary").with(user(currentUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messagesToday").value(15))
                .andExpect(jsonPath("$.filesShared").value(4));
    }
}
