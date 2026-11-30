package com.lakatango.backend.dto;

public record CustomerProfileResponse(
        Long id,
        String name,
        String email,
        String contactNumber) {
}
