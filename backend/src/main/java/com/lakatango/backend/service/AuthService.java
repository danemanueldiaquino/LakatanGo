package com.lakatango.backend.service;

import com.lakatango.backend.dto.RegisterRequest;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.EmailAlreadyRegisteredException;
import com.lakatango.backend.repository.UserRepository;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final int MIN_PASSWORD_LENGTH = 8;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User register(RegisterRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Registration request is required.");
        }

        String name = request.getName();
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name is required.");
        }

        String email = request.getEmail();
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }

        String password = request.getPassword();
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required.");
        }
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException("Password must contain at least 8 characters.");
        }

        String normalizedEmail = email.strip().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyRegisteredException();
        }

        User user = new User();
        user.setName(name.strip());
        user.setBusinessName(request.getBusinessName());
        user.setMarketArea(request.getMarketArea());
        user.setContactNumber(request.getContactNumber());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole("CUSTOMER");

        return userRepository.save(user);
    }
}
