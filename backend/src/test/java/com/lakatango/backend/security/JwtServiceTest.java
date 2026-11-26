package com.lakatango.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.lakatango.backend.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import java.security.SecureRandom;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    @Test
    void generatedTokenContainsExpectedClaimsAndExpiration() {
        JwtService jwtService = new JwtService(randomSecret(), 60_000);
        User user = user(42L, "buyer@example.com", "CUSTOMER");

        Claims claims = jwtService.parseClaims(jwtService.generateToken(user));

        assertEquals("buyer@example.com", claims.getSubject());
        assertEquals(42L, claims.get("userId", Number.class).longValue());
        assertEquals("buyer@example.com", claims.get("email", String.class));
        assertEquals("CUSTOMER", claims.get("role", String.class));
        assertTrue(claims.getExpiration().after(claims.getIssuedAt()));
    }

    @Test
    void tokenCannotBeVerifiedWithAnotherSigningKey() {
        JwtService issuer = new JwtService(randomSecret(), 60_000);
        JwtService verifier = new JwtService(randomSecret(), 60_000);

        String token = issuer.generateToken(user(42L, "buyer@example.com", "CUSTOMER"));

        assertThrows(JwtException.class, () -> verifier.parseClaims(token));
    }

    @Test
    void expiredTokenIsRejected() throws InterruptedException {
        JwtService jwtService = new JwtService(randomSecret(), 1_000);
        String token = jwtService.generateToken(user(42L, "buyer@example.com", "CUSTOMER"));

        Thread.sleep(1_500);

        assertThrows(JwtException.class, () -> jwtService.parseClaims(token));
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
