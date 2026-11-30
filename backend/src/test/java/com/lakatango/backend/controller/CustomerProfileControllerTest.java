package com.lakatango.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.dto.CustomerProfileResponse;
import com.lakatango.backend.dto.UpdateCustomerProfileRequest;
import com.lakatango.backend.dto.UpdateCustomerProfileResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.ApiExceptionHandler;
import com.lakatango.backend.exception.EmailAlreadyRegisteredException;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.CustomerProfileService;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = CustomerProfileController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class CustomerProfileControllerTest {

    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private CustomerProfileService profileService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void customerReadsOwnProfileWithoutSensitiveFields() throws Exception {
        when(profileService.getProfile("buyer@example.com"))
                .thenReturn(new CustomerProfileResponse(
                        42L, "Buyer", "buyer@example.com", "09123456789"));

        mockMvc.perform(get("/api/profile")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.name").value("Buyer"))
                .andExpect(jsonPath("$.email").value("buyer@example.com"))
                .andExpect(jsonPath("$.contactNumber").value("09123456789"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.role").doesNotExist());

        verify(profileService).getProfile("buyer@example.com");
    }

    @Test
    void customerUpdatesAuthenticatedProfileAndReceivesTokenForEmailChange() throws Exception {
        when(profileService.updateProfile(eq("buyer@example.com"), any()))
                .thenReturn(new UpdateCustomerProfileResponse(
                        new CustomerProfileResponse(
                                42L, "Dante", "new@example.com", "09170000000"),
                        "replacement.jwt"));

        mockMvc.perform(put("/api/profile")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "id": 100,
                                  "role": "ADMIN",
                                  "name": "Dante",
                                  "email": "new@example.com",
                                  "contactNumber": "09170000000"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.id").value(42))
                .andExpect(jsonPath("$.profile.email").value("new@example.com"))
                .andExpect(jsonPath("$.accessToken").value("replacement.jwt"))
                .andExpect(jsonPath("$.profile.password").doesNotExist())
                .andExpect(jsonPath("$.profile.role").doesNotExist());

        verify(profileService).updateProfile(eq("buyer@example.com"), any(UpdateCustomerProfileRequest.class));
    }

    @Test
    void duplicateEmailIsReportedAndAdministratorsCanReadTheirOwnProfile() throws Exception {
        when(profileService.updateProfile(eq("buyer@example.com"), any()))
                .thenThrow(new EmailAlreadyRegisteredException());
        when(profileService.getProfile("admin@example.com"))
                .thenReturn(new CustomerProfileResponse(
                        84L, "Administrator", "admin@example.com", null));

        mockMvc.perform(put("/api/profile")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Buyer","email":"taken@example.com","contactNumber":""}
                                """))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/profile")
                        .param("userId", "42")
                        .param("email", "buyer@example.com")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(84))
                .andExpect(jsonPath("$.email").value("admin@example.com"));

        verify(profileService).getProfile("admin@example.com");
    }

    @Test
    void administratorUpdatesOwnProfileAndReplacementTokenAuthenticatesNewEmail() throws Exception {
        User updatedAdmin = user("ada.byron@example.com", "ADMIN");
        updatedAdmin.setId(84L);
        updatedAdmin.setName("Ada Byron");
        updatedAdmin.setContactNumber("+1 (555) 123-4567");
        String replacementToken = jwtService.generateToken(updatedAdmin);
        when(profileService.updateProfile(
                eq("admin@example.com"), any(UpdateCustomerProfileRequest.class)))
                .thenReturn(new UpdateCustomerProfileResponse(
                        new CustomerProfileResponse(
                                84L, "Ada Byron", "ada.byron@example.com", "+1 (555) 123-4567"),
                        replacementToken));
        when(userRepository.findByEmail("ada.byron@example.com"))
                .thenReturn(Optional.of(updatedAdmin));
        when(profileService.getProfile("ada.byron@example.com"))
                .thenReturn(new CustomerProfileResponse(
                        84L, "Ada Byron", "ada.byron@example.com", "+1 (555) 123-4567"));

        mockMvc.perform(put("/api/profile")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "id": 42,
                                  "role": "CUSTOMER",
                                  "name": "Ada Byron",
                                  "email": "ada.byron@example.com",
                                  "contactNumber": "+1 (555) 123-4567"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.id").value(84))
                .andExpect(jsonPath("$.profile.name").value("Ada Byron"))
                .andExpect(jsonPath("$.profile.email").value("ada.byron@example.com"))
                .andExpect(jsonPath("$.profile.contactNumber").value("+1 (555) 123-4567"))
                .andExpect(jsonPath("$.accessToken").value(replacementToken));

        verify(profileService).updateProfile(
                eq("admin@example.com"),
                argThat(request -> "Ada Byron".equals(request.getName())
                        && "ada.byron@example.com".equals(request.getEmail())
                        && "+1 (555) 123-4567".equals(request.getContactNumber())));

        var claims = jwtService.parseClaims(replacementToken);
        assertEquals("ada.byron@example.com", claims.getSubject());
        assertEquals("ADMIN", claims.get("role", String.class));

        mockMvc.perform(get("/api/profile")
                        .header("Authorization", "Bearer " + replacementToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(84))
                .andExpect(jsonPath("$.email").value("ada.byron@example.com"));

        verify(profileService).getProfile("ada.byron@example.com");
    }

    @Test
    void profileApiRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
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
        user.setName("Test user");
        user.setPassword("stored-hash");
        user.setRole(role);
        return user;
    }
}
