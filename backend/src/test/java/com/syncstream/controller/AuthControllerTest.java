package com.syncstream.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.syncstream.dto.LoginRequest;
import com.syncstream.dto.RegisterRequest;
import com.syncstream.model.User;
import com.syncstream.repository.UserRepository;
import com.syncstream.security.CustomUserDetailsService;
import com.syncstream.security.JwtTokenProvider;
import com.syncstream.service.PresenceService;
import com.syncstream.pubsub.RedisMessagePublisher;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.syncstream.config.SecurityConfig;
import org.springframework.context.annotation.Import;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
public class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AuthenticationManager authenticationManager;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private PasswordEncoder passwordEncoder;

    @MockBean
    private JwtTokenProvider tokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @MockBean
    private PresenceService presenceService;

    @MockBean
    private RedisMessagePublisher redisMessagePublisher;

    @MockBean
    private com.syncstream.service.RoomService roomService;

    @MockBean
    private com.syncstream.repository.RoomRepository roomRepository;

    @MockBean
    private com.syncstream.security.TotpService totpService;

    @Test
    public void testRegisterUser_Success() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("testuser");
        request.setEmail("testuser@example.com");
        request.setDisplayName("Test User");
        request.setPassword("password123");

        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("encodedPassword");
        
        Authentication auth = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(tokenProvider.generateToken(auth)).thenReturn("mockJwtToken");

        mockMvc.perform(post("/api/auth/register")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("mockJwtToken"))
                .andExpect(jsonPath("$.username").value("testuser"));

        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    public void testRegisterUser_DuplicateUsername() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("duplicateUser");
        request.setEmail("duplicate@example.com");
        request.setDisplayName("Duplicate User");
        request.setPassword("password123");

        when(userRepository.existsByUsername("duplicateUser")).thenReturn(true);

        mockMvc.perform(post("/api/auth/register")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Username is already taken!"));

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    public void testRegisterUser_ValidationFailure() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("us"); // too short (min 3)
        request.setEmail("invalidemail");
        request.setDisplayName("");
        request.setPassword("123"); // too short (min 6)

        mockMvc.perform(post("/api/auth/register")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void testAuthenticateUser_Success() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setUsername("testuser");
        request.setPassword("password123");

        User user = User.builder().id("user-123").username("testuser").build();

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(user);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(tokenProvider.generateToken(auth)).thenReturn("mockJwtToken");

        mockMvc.perform(post("/api/auth/login")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("mockJwtToken"))
                .andExpect(jsonPath("$.userId").value("user-123"))
                .andExpect(jsonPath("$.username").value("testuser"));
    }

    @Test
    @WithMockUser(username = "testuser")
    public void testGetCurrentUser_Authenticated() throws Exception {
        // Build mock User details that AuthPrincipal will inject.
        User user = User.builder()
                .id("user-123")
                .username("testuser")
                .createdAt(Instant.parse("2026-08-24T12:00:00Z"))
                .build();

        mockMvc.perform(get("/api/auth/me")
                .contentType(MediaType.APPLICATION_JSON)
                .with(user(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("user-123"))
                .andExpect(jsonPath("$.username").value("testuser"))
                .andExpect(jsonPath("$.createdAt").value("2026-08-24T12:00:00Z"));
    }

    @Test
    public void testGetCurrentUser_Unauthenticated() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testUpdatePassword_ValidatesCurrentAndSavesEncodedNew() throws Exception {
        User dbUser = User.builder().id("user-123").username("testuser").password("encodedOld").build();
        when(userRepository.findById("user-123")).thenReturn(java.util.Optional.of(dbUser));
        when(passwordEncoder.matches("wrongOld", "encodedOld")).thenReturn(false);
        when(passwordEncoder.matches("correctOld", "encodedOld")).thenReturn(true);
        when(passwordEncoder.encode("newSecret123")).thenReturn("encodedNew");

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/auth/password")
                        .with(csrf())
                        .with(user(dbUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"wrongOld\",\"newPassword\":\"newSecret123\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/auth/password")
                        .with(csrf())
                        .with(user(dbUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"correctOld\",\"newPassword\":\"newSecret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password updated successfully."));

        verify(userRepository).save(dbUser);
    }

    @Test
    public void testLogin_EnforcesTwoFactorWhenEnabled() throws Exception {
        User tfaUser = User.builder()
                .id("user-2fa")
                .username("alice")
                .password("encoded")
                .twoFactorEnabled(true)
                .twoFactorSecret("JBSWY3DPEHPK3PXP")
                .build();
        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(tfaUser);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(userRepository.findById("user-2fa")).thenReturn(java.util.Optional.of(tfaUser));
        when(totpService.verifyCode("JBSWY3DPEHPK3PXP", "123456")).thenReturn(true);
        when(tokenProvider.generateToken(auth)).thenReturn("jwt-2fa");

        // Missing code -> 401 with requiresTwoFactor
        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"pass\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.requiresTwoFactor").value(true));

        // Valid code -> 200 OK
        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"pass\",\"twoFactorCode\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-2fa"));
    }

    @Test
    public void testTotpService_GeneratesAndVerifiesCodes() {
        com.syncstream.security.TotpService realTotp = new com.syncstream.security.TotpService();
        String secret = realTotp.generateSecret();
        String code = realTotp.generateCodeForCurrentWindow(secret);
        org.junit.jupiter.api.Assertions.assertTrue(realTotp.verifyCode(secret, code));
        org.junit.jupiter.api.Assertions.assertFalse(realTotp.verifyCode(secret, "000000".equals(code) ? "111111" : "000000"));
    }
}
