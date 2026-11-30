package com.lakatango.backend.controller;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.ApiExceptionHandler;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.CustomerNotificationService;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = CustomerNotificationController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class CustomerNotificationControllerTest {
    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private CustomerNotificationService notificationService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void customerUsesAuthenticatedPrincipalForUnreadCount() throws Exception {
        when(notificationService.getUnreadCount("buyer@example.com")).thenReturn(3L);

        mockMvc.perform(get("/api/customer/notifications/unread-count")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(3));

        verify(notificationService).getUnreadCount("buyer@example.com");
    }

    @Test
    void administratorCannotReadCustomerNotifications() throws Exception {
        mockMvc.perform(get("/api/customer/notifications")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/customer/notifications/read-all")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isForbidden());

        verify(notificationService, never()).getNotifications("admin@example.com");
        verify(notificationService, never()).markAllRead("admin@example.com");
    }

    private String bearerToken(String email, String role) {
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user(email, role)));
        return "Bearer " + jwtService.generateToken(user(email, role));
    }

    private static String createRandomSecret() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }

    private static User user(String email, String role) {
        User user = new User();
        user.setId(42L);
        user.setEmail(email);
        user.setName("Customer");
        user.setPassword("stored-hash");
        user.setRole(role);
        return user;
    }
}
