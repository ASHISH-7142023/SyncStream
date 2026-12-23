package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.CustomEmoji;
import com.syncstream.model.User;
import com.syncstream.repository.CustomEmojiRepository;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.FileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(EmojiController.class)
@Import(SecurityConfig.class)
public class EmojiControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CustomEmojiRepository emojiRepository;

    @MockBean
    private FileService fileService;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void createEmoji_rejectsInvalidShortcutOrSvgOrEmptyFile() throws Exception {
        User currentUser = User.builder().id("u-1").username("ashish").build();

        MockMultipartFile validPng = new MockMultipartFile("file", "icon.png", "image/png", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/emojis")
                        .file(validPng)
                        .param("shortcut", "!!!")
                        .with(user(currentUser)))
                .andExpect(status().isBadRequest());

        MockMultipartFile svgFile = new MockMultipartFile("file", "bad.svg", "image/svg+xml", "<svg/>".getBytes());
        mockMvc.perform(multipart("/api/emojis")
                        .file(svgFile)
                        .param("shortcut", "party")
                        .with(user(currentUser)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createEmoji_acceptsValidRasterImageAndShortcut() throws Exception {
        User currentUser = User.builder().id("u-1").username("ashish").build();
        MockMultipartFile validPng = new MockMultipartFile("file", "parrot.png", "image/png", new byte[]{1, 2, 3});

        when(emojiRepository.existsByShortcut("party_parrot")).thenReturn(false);
        when(fileService.storeFile(any())).thenReturn("file-123");
        when(emojiRepository.save(any(CustomEmoji.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(multipart("/api/emojis")
                        .file(validPng)
                        .param("shortcut", ":Party_Parrot:")
                        .with(user(currentUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shortcut").value("party_parrot"))
                .andExpect(jsonPath("$.imageUrl").value("/api/files/file-123"));
    }
}
