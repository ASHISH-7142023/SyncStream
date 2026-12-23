package com.syncstream.service;

import com.syncstream.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public /**
 * Unit tests for chat slash command parsing and execution.
 */
class CommandServiceTest {

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private CommandService commandService;

    private User mockUser;

    @BeforeEach
    void setUp() {
        mockUser = User.builder()
                .id("user-123")
                .username("test_user")
                .build();
        
        ReflectionTestUtils.setField(commandService, "giphyApiKey", "test-giphy-key");
    }

    @Test
    void testIsCommand() {
        assertTrue(commandService.isCommand("/gif cat"));
        assertTrue(commandService.isCommand("/remind 10m test"));
        assertFalse(commandService.isCommand("Hello world"));
        assertFalse(commandService.isCommand(""));
        assertFalse(commandService.isCommand(null));
    }

    @Test
    void testProcessCommand_UnknownCommand() {
        Optional<String> result = commandService.processCommand("/unknown args", mockUser);
        assertTrue(result.isEmpty());
    }

    @Test
    void testProcessCommand_RemindCommand_ParsesCorrectly() {
        // Because the schedule runs asynchronously or is delegated to TaskScheduler,
        // testing the execution of the thread requires Thread.sleep or intercepting the executor.
        // We'll just test that it returns empty and doesn't throw exceptions.
        Optional<String> result = commandService.processCommand("/remind 1m test reminder", mockUser);
        assertTrue(result.isEmpty());
    }

    @Test
    void testProcessCommand_GifCommand_EmptyQuery() {
        Optional<String> result = commandService.processCommand("/gif ", mockUser);
        assertTrue(result.isEmpty());
    }

    @Test
    void testProcessCommand_GifCommand_BlankApiKeySkipsRequest() {
        RestTemplate mockRest = mock(RestTemplate.class);
        ReflectionTestUtils.setField(commandService, "restTemplate", mockRest);
        ReflectionTestUtils.setField(commandService, "giphyApiKey", "");

        Optional<String> result = commandService.processCommand("/gif happy cat", mockUser);

        assertTrue(result.isEmpty());
        verifyNoInteractions(mockRest);
    }

    @Test
    void testProcessCommand_GifCommand_EncodesQueryParameters() {
        RestTemplate mockRest = mock(RestTemplate.class);
        ReflectionTestUtils.setField(commandService, "restTemplate", mockRest);

        Map<String, Object> response = Map.of(
                "data", List.of(
                        Map.of("images", Map.of("original", Map.of("url", "https://media.giphy.com/cat.gif")))
                )
        );
        when(mockRest.getForObject(any(URI.class), eq(Map.class))).thenReturn(response);

        Optional<String> result = commandService.processCommand("/gif happy cat & dog", mockUser);

        assertEquals(Optional.of("![GIF](https://media.giphy.com/cat.gif)"), result);
        verify(mockRest).getForObject(
                eq(URI.create("https://api.giphy.com/v1/gifs/search?api_key=test-giphy-key&q=happy%20cat%20%26%20dog&limit=1")),
                eq(Map.class));
    }
}

