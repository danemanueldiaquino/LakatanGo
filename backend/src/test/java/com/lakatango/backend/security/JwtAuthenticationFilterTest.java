package com.lakatango.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.lakatango.backend.entity.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.Base64;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

class JwtAuthenticationFilterTest {

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void validTokenUsesCurrentAuthoritiesLoadedFromTheDatabase()
            throws ServletException, IOException {
        JwtService jwtService = new JwtService(randomSecret(), 60_000);
        User tokenUser = user(42L, "buyer@example.com", "CUSTOMER");
        String token = jwtService.generateToken(tokenUser);

        DatabaseUserDetailsService userDetailsService = mock(DatabaseUserDetailsService.class);
        UserDetails currentUser = org.springframework.security.core.userdetails.User
                .withUsername("buyer@example.com")
                .password("stored-hash")
                .authorities("ROLE_ADMIN")
                .build();
        when(userDetailsService.loadUserByUsername("buyer@example.com"))
                .thenReturn(currentUser);

        JwtAuthenticationFilter filter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = (servletRequest, servletResponse) -> {
        };

        filter.doFilter(request, response, chain);

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(authentication);
        assertEquals("buyer@example.com", authentication.getName());
        assertEquals("ROLE_ADMIN", authentication.getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void invalidTokenDoesNotAuthenticateTheRequest() throws ServletException, IOException {
        JwtService jwtService = new JwtService(randomSecret(), 60_000);
        DatabaseUserDetailsService userDetailsService = mock(DatabaseUserDetailsService.class);
        when(userDetailsService.loadUserByUsername("buyer@example.com"))
                .thenThrow(new UsernameNotFoundException("Account was not found."));

        JwtAuthenticationFilter filter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer invalid.token.value");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = (servletRequest, servletResponse) -> {
        };

        filter.doFilter(request, response, chain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    private String randomSecret() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }

    private User user(Long id, String email, String role) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setRole(role);
        return user;
    }
}
