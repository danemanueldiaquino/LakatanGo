package com.lakatango.backend.config;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.controller.AuthController;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.AuthService;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@WebMvcTest(controllers = {
        AuthController.class
})
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        SecurityConfigurationTest.ProbeControllerConfiguration.class
})
class SecurityConfigurationTest {

    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void protectedEndpointRejectsRequestsWithoutAToken() throws Exception {
        mockMvc.perform(get("/api/private"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointRejectsInvalidTokens() throws Exception {
        mockMvc.perform(get("/api/private")
                        .header("Authorization", "Bearer invalid.token.value"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointUsesTheCurrentDatabaseRole() throws Exception {
        User tokenUser = user("buyer@example.com", "CUSTOMER");
        User databaseUser = user("buyer@example.com", "ADMIN");
        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(databaseUser));

        String token = jwtService.generateToken(tokenUser);

        mockMvc.perform(get("/api/private")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authority").value("ROLE_ADMIN"));
    }

    private static String createRandomSecret() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }

    private User user(String email, String role) {
        User user = new User();
        user.setId(42L);
        user.setEmail(email);
        user.setName("Buyer");
        user.setPassword("stored-hash");
        user.setRole(role);
        return user;
    }

    @TestConfiguration
    static class ProbeControllerConfiguration {

        @Bean
        ProtectedProbeController protectedProbeController() {
            return new ProtectedProbeController();
        }
    }

    @RestController
    static class ProtectedProbeController {

        @GetMapping("/api/private")
        public Map<String, String> privateEndpoint(Authentication authentication) {
            String authority = authentication.getAuthorities().iterator().next().getAuthority();
            return Map.of("authority", authority);
        }
    }
}
