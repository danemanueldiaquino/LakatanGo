package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.dto.LoginRequest;
import com.lakatango.backend.dto.LoginResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.InvalidCredentialsException;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.JwtService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

class AuthServiceTest {

    private UserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void loginReturnsTokenAndSafeUserInfoWhenCredentialsMatch() {
        LoginRequest request = loginRequest("buyer@example.com", "correct-password");
        User user = user(42L, "buyer@example.com", "stored-hash", "CUSTOMER");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("correct-password", "stored-hash")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("signed.jwt.value");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);

        LoginResponse response = authService.login(request);

        assertEquals("signed.jwt.value", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(900L, response.expiresIn());
        assertEquals(42L, response.user().id());
        assertEquals("buyer@example.com", response.user().email());
        assertEquals("CUSTOMER", response.user().role());
        verify(passwordEncoder).matches("correct-password", "stored-hash");
    }

    @Test
    void loginRejectsIncorrectPasswordWithGenericMessage() {
        LoginRequest request = loginRequest("buyer@example.com", "incorrect");
        User user = user(42L, "buyer@example.com", "stored-hash", "CUSTOMER");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("incorrect", "stored-hash")).thenReturn(false);

        InvalidCredentialsException exception = assertThrows(
                InvalidCredentialsException.class,
                () -> authService.login(request));

        assertEquals("Invalid email or password.", exception.getMessage());
    }

    @Test
    void loginRejectsUnknownEmailWithTheSameGenericMessage() {
        LoginRequest request = loginRequest("missing@example.com", "some-password");
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        InvalidCredentialsException exception = assertThrows(
                InvalidCredentialsException.class,
                () -> authService.login(request));

        assertEquals("Invalid email or password.", exception.getMessage());
    }

    private LoginRequest loginRequest(String email, String password) {
        LoginRequest request = new LoginRequest();
        request.setEmail(email);
        request.setPassword(password);
        return request;
    }

    private User user(Long id, String email, String passwordHash, String role) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setPassword(passwordHash);
        user.setName("Buyer");
        user.setRole(role);
        return user;
    }
}
