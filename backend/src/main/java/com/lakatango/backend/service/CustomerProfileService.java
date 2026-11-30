package com.lakatango.backend.service;

import com.lakatango.backend.dto.CustomerProfileResponse;
import com.lakatango.backend.dto.UpdateCustomerProfileRequest;
import com.lakatango.backend.dto.UpdateCustomerProfileResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.EmailAlreadyRegisteredException;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.JwtService;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerProfileService {

    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_EMAIL_LENGTH = 150;
    private static final int MAX_CONTACT_NUMBER_LENGTH = 30;
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern CONTACT_NUMBER_PATTERN =
            Pattern.compile("^[+()\\d][+()\\d\\s.-]*$");

    private final UserRepository userRepository;
    private final JwtService jwtService;

    public CustomerProfileService(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public CustomerProfileResponse getProfile(String authenticatedEmail) {
        return toResponse(findUser(authenticatedEmail));
    }

    @Transactional
    public UpdateCustomerProfileResponse updateProfile(
            String authenticatedEmail, UpdateCustomerProfileRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Profile details are required.");
        }

        User user = findUser(authenticatedEmail);
        String name = requiredTrimmed(request.getName(), "Name");
        String email = requiredTrimmed(request.getEmail(), "Email").toLowerCase(Locale.ROOT);
        String contactNumber = optionalTrimmed(request.getContactNumber());

        if (name.length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Name must be 100 characters or fewer.");
        }
        if (email.length() > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("Enter a valid email address (maximum 150 characters).");
        }
        if (contactNumber != null
                && (contactNumber.length() > MAX_CONTACT_NUMBER_LENGTH
                || !CONTACT_NUMBER_PATTERN.matcher(contactNumber).matches()
                || contactNumber.chars().filter(Character::isDigit).count() < 7)) {
            throw new IllegalArgumentException("Enter a valid contact number.");
        }

        boolean emailChanged = !email.equals(user.getEmail());
        if (emailChanged && userRepository.existsByEmail(email)) {
            throw new EmailAlreadyRegisteredException();
        }

        user.setName(name);
        user.setEmail(email);
        user.setContactNumber(contactNumber);
        User updatedUser = userRepository.save(user);

        String replacementToken = emailChanged ? jwtService.generateToken(updatedUser) : null;
        return new UpdateCustomerProfileResponse(toResponse(updatedUser), replacementToken);
    }

    private User findUser(String authenticatedEmail) {
        return userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new IllegalArgumentException(
                        "The authenticated account could not be found."));
    }

    private CustomerProfileResponse toResponse(User user) {
        return new CustomerProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getContactNumber());
    }

    private String requiredTrimmed(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(fieldName + " is required.");
        }
        return value.strip();
    }

    private String optionalTrimmed(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
