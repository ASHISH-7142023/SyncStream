package com.syncstream.service;

import com.syncstream.dto.ChatMessageRequest;
import com.syncstream.model.GameData;
import com.syncstream.model.Message;
import com.syncstream.model.MessageType;
import com.syncstream.model.PollData;
import com.syncstream.model.User;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public /**
 * Validates message persistence, read receipts, and broadcasting.
 */
class MessageServiceTest {

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private NotificationService notificationService;

    @Mock
    private LinkPreviewService linkPreviewService;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    @Mock
    private CommandService commandService;

    @InjectMocks
    private MessageService messageService;

    @Test
    void testSaveMessage() {
        User sender = User.builder().id("user-1").username("Ashish").build();
        Message mockSaved = Message.builder()
                .roomId("room-1")
                .senderId("user-1")
                .senderName("Ashish")
                .content("Hello World")
                .messageType(MessageType.TEXT)
                .sequenceNumber(5L)
                .build();

        when(userRepository.findById("user-1")).thenReturn(Optional.of(sender));
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment(anyString())).thenReturn(5L);
        when(messageRepository.save(any(Message.class))).thenReturn(mockSaved);
        when(commandService.isCommand(anyString())).thenReturn(false);

        ChatMessageRequest request = new ChatMessageRequest();
        request.setContent("Hello World");
        request.setMessageType("TEXT");

        Message saved = messageService.saveMessage("room-1", "user-1", request);

        assertNotNull(saved);
        assertEquals(5L, saved.getSequenceNumber());
        assertEquals("Ashish", saved.getSenderName());
        verify(messageRepository, times(1)).save(any(Message.class));
    }

    @Test
    void testProcessGameMove_postMoveOneVsBotToggleAndBotWin() {
        List<String> board = new ArrayList<>(Arrays.asList(
                "X", "X", "O",
                "X", "O", null,
                null, null, null
        ));
        GameData gameData = GameData.builder()
                .gameType("TICTACTOE")
                .board(board)
                .player1Id("user-1")
                .player1Name("Ashish")
                .player2Id(null)
                .currentTurnId(null)
                .isGameOver(false)
                .build();
        Message gameMsg = Message.builder()
                .id("game-1")
                .roomId("room-1")
                .messageType(MessageType.GAME_TICTACTOE)
                .gameData(gameData)
                .build();

        when(messageRepository.findById("game-1")).thenReturn(Optional.of(gameMsg));
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> inv.getArgument(0));

        // Player 1 plays cell 5 with vsBot=true after move 1: bot completes [2,4,6] diagonal and wins
        Message result = messageService.processGameMove("game-1", 5, "user-1", "Ashish", true);

        assertEquals("SYNCBOT", result.getGameData().getPlayer2Id());
        assertEquals("O", result.getGameData().getBoard().get(6));
        assertTrue(result.getGameData().isGameOver());
        assertEquals("SYNCBOT", result.getGameData().getWinnerId());
        assertNull(result.getGameData().getCurrentTurnId());
    }

    @Test
    void testProcessGameMove_player2JoinsAndRejectsFinishedGame() {
        List<String> board = new ArrayList<>(Arrays.asList(
                "X", null, null,
                null, null, null,
                null, null, null
        ));
        GameData gameData = GameData.builder()
                .gameType("TICTACTOE")
                .board(board)
                .player1Id("user-1")
                .player1Name("Ashish")
                .player2Id(null)
                .currentTurnId(null)
                .isGameOver(false)
                .build();
        Message gameMsg = Message.builder()
                .id("game-2")
                .roomId("room-1")
                .messageType(MessageType.GAME_TICTACTOE)
                .gameData(gameData)
                .build();

        when(messageRepository.findById("game-2")).thenReturn(Optional.of(gameMsg));
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> inv.getArgument(0));

        Message afterJoin = messageService.processGameMove("game-2", 4, "user-2", "Sam", false);

        assertEquals("user-2", afterJoin.getGameData().getPlayer2Id());
        assertEquals("O", afterJoin.getGameData().getBoard().get(4));
        assertEquals("user-1", afterJoin.getGameData().getCurrentTurnId());

        afterJoin.getGameData().setGameOver(true);
        assertThrows(IllegalStateException.class, () ->
                messageService.processGameMove("game-2", 1, "user-1", "Ashish", false));
    }

    @Test
    void testVotePoll_switchesVoteWhenSingleChoice() {
        HashMap<Integer, List<String>> votes = new HashMap<>();
        votes.put(0, new ArrayList<>(List.of("user-1")));
        votes.put(1, new ArrayList<>());

        PollData poll = PollData.builder()
                .question("Favorite view?")
                .options(List.of("Chat", "Whiteboard"))
                .votes(votes)
                .multipleChoice(false)
                .build();
        Message pollMsg = Message.builder()
                .id("poll-1")
                .roomId("room-1")
                .messageType(MessageType.POLL)
                .pollData(poll)
                .build();

        when(messageRepository.findById("poll-1")).thenReturn(Optional.of(pollMsg));
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> inv.getArgument(0));

        Message updated = messageService.votePoll("poll-1", 1, "user-1");

        assertFalse(updated.getPollData().getVotes().get(0).contains("user-1"));
        assertTrue(updated.getPollData().getVotes().get(1).contains("user-1"));
    }

    @Test
    void testCrossRoomActions_rejectMismatchedRoomId() {
        Message foreignMsg = Message.builder()
                .id("msg-room-a")
                .roomId("room-a")
                .senderId("user-1")
                .messageType(MessageType.POLL)
                .build();

        when(messageRepository.findById("msg-room-a")).thenReturn(Optional.of(foreignMsg));

        assertThrows(SecurityException.class, () ->
                messageService.toggleReactionInRoom("room-b", "msg-room-a", "👍", "user-2"));
        assertThrows(SecurityException.class, () ->
                messageService.editMessageInRoom("room-b", "msg-room-a", "hacked", "user-1"));
        assertThrows(SecurityException.class, () ->
                messageService.deleteMessageInRoom("room-b", "msg-room-a", "user-1"));
        assertThrows(SecurityException.class, () ->
                messageService.votePollInRoom("room-b", "msg-room-a", 0, "user-2"));
        assertThrows(SecurityException.class, () ->
                messageService.processGameMoveInRoom("room-b", "msg-room-a", 0, "user-2", "Sam", false));
        assertThrows(SecurityException.class, () ->
                messageService.getRepliesInRoom("room-b", "msg-room-a"));
    }
}

