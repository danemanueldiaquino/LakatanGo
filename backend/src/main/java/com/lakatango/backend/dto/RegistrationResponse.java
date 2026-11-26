package com.lakatango.backend.dto;

public record RegistrationResponse(
        String message,
        Long id,
        String name,
        String email,
        String role) {
}
