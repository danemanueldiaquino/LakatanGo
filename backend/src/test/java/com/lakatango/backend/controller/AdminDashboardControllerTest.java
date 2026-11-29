package com.lakatango.backend.controller;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.dto.AdminDashboardResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.ApiExceptionHandler;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.AdminDashboardService;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AdminDashboardController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class AdminDashboardControllerTest {
    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AdminDashboardService dashboardService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void dashboardRequiresAdministratorRole() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isForbidden());

        verify(dashboardService, never()).getDashboard("daily");
    }

    @Test
    void administratorCanLoadTheRequestedPeriod() throws Exception {
        var response = new AdminDashboardResponse(
                new AdminDashboardResponse.Statistics(2, 4, 1, 0, 3, new BigDecimal("75.00")),
                new AdminDashboardResponse.Payments(1, 2, 3, 0),
                new AdminDashboardResponse.Inventory(4, 1, 2, 1),
                new AdminDashboardResponse.Deliveries(2, 1, 1, 4),
                "weekly",
                List.of(new AdminDashboardResponse.SalesBucket("2026-11-23", new BigDecimal("25.00"))),
                List.of());
        when(dashboardService.getDashboard("weekly")).thenReturn(response);

        mockMvc.perform(get("/api/admin/dashboard")
                        .param("period", "weekly")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statistics.totalSales").value(75.00))
                .andExpect(jsonPath("$.payments.gcashPendingVerification").value(1))
                .andExpect(jsonPath("$.inventory.reservedCrates").value(1))
                .andExpect(jsonPath("$.deliveries.scheduledToday").value(2))
                .andExpect(jsonPath("$.sales[0].date").value("2026-11-23"));

        verify(dashboardService).getDashboard("weekly");
    }

    private String bearerToken(String email, String role) {
        User tokenUser = user(email, role);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user(email, role)));
        return "Bearer " + jwtService.generateToken(tokenUser);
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
        user.setName("Test user");
        user.setPassword("stored-hash");
        user.setRole(role);
        return user;
    }
}
