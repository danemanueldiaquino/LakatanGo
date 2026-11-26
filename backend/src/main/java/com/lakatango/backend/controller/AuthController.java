
package com.lakatango.backend.controller;

import com.lakatango.backend.dto.RegisterRequest;
import com.lakatango.backend.dto.RegistrationResponse;
import com.lakatango.backend.dto.LoginRequest;
import com.lakatango.backend.dto.LoginResponse;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> register(@RequestBody RegisterRequest request) {
        User user = authService.register(request);

        RegistrationResponse response = new RegistrationResponse(
                "Account registered successfully",
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }
}
