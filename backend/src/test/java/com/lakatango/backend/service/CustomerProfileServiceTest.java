package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.dto.CustomerProfileResponse;
import com.lakatango.backend.dto.UpdateCustomerProfileRequest;
import com.lakatango.backend.dto.UpdateCustomerProfileResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.EmailAlreadyRegisteredException;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.JwtService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CustomerProfileServiceTest {

    private UserRepository userRepository;
    private JwtService jwtService;
    private CustomerProfileService profileService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        jwtService = mock(JwtService.class);
        profileService = new CustomerProfileService(userRepository, jwtService);
    }

    @Test
    void updateChangesOnlyProfileFieldsForAuthenticatedUser() {
        User user = customer("buyer@example.com");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        UpdateCustomerProfileResponse response = profileService.updateProfile(
                "buyer@example.com",
                request("  Dante Caminos Diaquino ", " BUYER@example.com ", " 0917 000 0000 "));

        assertEquals(new CustomerProfileResponse(
                42L, "Dante Caminos Diaquino", "buyer@example.com", "0917 000 0000"),
                response.profile());
        assertNull(response.accessToken());
        assertEquals("CUSTOMER", user.getRole());
        assertEquals("stored-hash", user.getPassword());
        verify(userRepository, never()).existsByEmail("buyer@example.com");
    }

    @Test
    void changedEmailMustBeUniqueAndReturnsReplacementToken() {
        User user = customer("buyer@example.com");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(userRepository.save(user)).thenReturn(user);
        when(jwtService.generateToken(user)).thenReturn("replacement.jwt");

        UpdateCustomerProfileResponse response = profileService.updateProfile(
                "buyer@example.com",
                request("Dante", "NEW@example.com", "09170000000"));

        assertEquals("new@example.com", response.profile().email());
        assertEquals("replacement.jwt", response.accessToken());
        verify(jwtService).generateToken(user);
    }

    @Test
    void administratorUpdatesOwnProfileAndGetsTokenForChangedEmail() {
        User admin = customer("admin@example.com");
        admin.setRole("ADMIN");
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(userRepository.existsByEmail("ada.byron@example.com")).thenReturn(false);
        when(userRepository.save(admin)).thenReturn(admin);
        when(jwtService.generateToken(admin)).thenReturn("replacement-admin.jwt");

        UpdateCustomerProfileResponse response = profileService.updateProfile(
                "admin@example.com",
                request("Ada Byron", "ada.byron@example.com", "+1 (555) 123-4567"));

        assertEquals(new CustomerProfileResponse(
                42L, "Ada Byron", "ada.byron@example.com", "+1 (555) 123-4567"),
                response.profile());
        assertEquals("replacement-admin.jwt", response.accessToken());
        assertEquals("ADMIN", admin.getRole());
        verify(userRepository).findByEmail("admin@example.com");
        verify(userRepository).save(admin);
        verify(jwtService).generateToken(admin);
    }

    @Test
    void duplicateEmailIsRejectedWithoutSaving() {
        User user = customer("buyer@example.com");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(userRepository.existsByEmail("taken@example.com")).thenReturn(true);

        assertThrows(EmailAlreadyRegisteredException.class, () -> profileService.updateProfile(
                "buyer@example.com",
                request("Dante", "taken@example.com", "09170000000")));
        verify(userRepository, never()).save(user);
    }

    @Test
    void administratorCannotChangeProfileToAnotherUsersEmail() {
        User admin = customer("admin@example.com");
        admin.setRole("ADMIN");
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(userRepository.existsByEmail("buyer@example.com")).thenReturn(true);

        assertThrows(EmailAlreadyRegisteredException.class, () -> profileService.updateProfile(
                "admin@example.com",
                request("Admin", "buyer@example.com", "09170000000")));

        verify(userRepository).findByEmail("admin@example.com");
        verify(userRepository, never()).findByEmail("buyer@example.com");
        verify(userRepository, never()).save(admin);
    }

    @Test
    void invalidNameEmailAndContactNumberAreRejected() {
        User user = customer("buyer@example.com");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));

        assertThrows(IllegalArgumentException.class, () -> profileService.updateProfile(
                "buyer@example.com", request(" ", "buyer@example.com", "09170000000")));
        assertThrows(IllegalArgumentException.class, () -> profileService.updateProfile(
                "buyer@example.com", request("Dante", "not-an-email", "09170000000")));
        assertThrows(IllegalArgumentException.class, () -> profileService.updateProfile(
                "buyer@example.com", request("Dante", "buyer@example.com", "abc")));
        verify(userRepository, never()).save(user);
    }

    private UpdateCustomerProfileRequest request(String name, String email, String contactNumber) {
        UpdateCustomerProfileRequest request = new UpdateCustomerProfileRequest();
        request.setName(name);
        request.setEmail(email);
        request.setContactNumber(contactNumber);
        return request;
    }

    private User customer(String email) {
        User user = new User();
        user.setId(42L);
        user.setName("Buyer");
        user.setEmail(email);
        user.setContactNumber("09123456789");
        user.setRole("CUSTOMER");
        user.setPassword("stored-hash");
        return user;
    }
}
