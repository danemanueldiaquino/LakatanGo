package com.lakatango.backend.dto;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserInfo user) {

    public record UserInfo(Long id, String name, String email, String role) {
    }
}
