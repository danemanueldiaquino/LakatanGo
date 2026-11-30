package com.lakatango.backend.controller;

import com.lakatango.backend.dto.CustomerProfileResponse;
import com.lakatango.backend.dto.UpdateCustomerProfileRequest;
import com.lakatango.backend.dto.UpdateCustomerProfileResponse;
import com.lakatango.backend.service.CustomerProfileService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
@PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
public class CustomerProfileController {

    private final CustomerProfileService profileService;

    public CustomerProfileController(CustomerProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public CustomerProfileResponse getProfile(Authentication authentication) {
        return profileService.getProfile(authentication.getName());
    }

    @PutMapping
    public UpdateCustomerProfileResponse updateProfile(
            Authentication authentication,
            @RequestBody UpdateCustomerProfileRequest request) {
        return profileService.updateProfile(authentication.getName(), request);
    }
}
