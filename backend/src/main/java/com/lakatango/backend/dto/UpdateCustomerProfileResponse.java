package com.lakatango.backend.dto;

public record UpdateCustomerProfileResponse(
        CustomerProfileResponse profile,
        String accessToken) {
}
