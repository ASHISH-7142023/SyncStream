package com.syncstream.controller;

import com.syncstream.config.SecurityConfig;
import com.syncstream.model.User;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.FileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FileController.class)
@Import(SecurityConfig.class)
public class FileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FileService fileService;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void getFile_requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/files/file-1"))
                .andExpect(status().isForbidden());
    }

    @Test
    void getFile_forcesAttachmentAndOctetStreamForSvgOrHtml() throws Exception {
        User authUser = User.builder().id("u-1").username("ashish").build();
        GridFsResource resource = mock(GridFsResource.class);
        when(resource.getContentType()).thenReturn("image/svg+xml");
        when(resource.getFilename()).thenReturn("xss.svg");
        when(resource.getInputStream()).thenReturn(new ByteArrayInputStream("<svg/>".getBytes()));
        when(fileService.getFile("file-svg")).thenReturn(resource);

        mockMvc.perform(get("/api/files/file-svg").with(user(authUser)))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("attachment;")))
                .andExpect(content().contentType("application/octet-stream"));
    }

    @Test
    void getFile_allowsInlineForSafePngImages() throws Exception {
        User authUser = User.builder().id("u-1").username("ashish").build();
        GridFsResource resource = mock(GridFsResource.class);
        when(resource.getContentType()).thenReturn("image/png");
        when(resource.getFilename()).thenReturn("photo.png");
        when(resource.getInputStream()).thenReturn(new ByteArrayInputStream(new byte[]{1, 2, 3}));
        when(fileService.getFile("file-png")).thenReturn(resource);

        mockMvc.perform(get("/api/files/file-png").with(user(authUser)))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("inline;")))
                .andExpect(content().contentType("image/png"));
    }

    @Test
    void storeFile_rejectsBlockedExecutableExtensionAndInvalidIds() throws Exception {
        com.syncstream.service.FileService realFileService = new com.syncstream.service.FileService(null);
        org.springframework.mock.web.MockMultipartFile exeFile =
                new org.springframework.mock.web.MockMultipartFile(
                        "file", "malware.exe", "application/octet-stream", new byte[]{1, 2, 3});

        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class, () ->
                realFileService.storeFile(exeFile));
        org.junit.jupiter.api.Assertions.assertNull(realFileService.getFile("not-a-valid-objectid"));
    }
}
