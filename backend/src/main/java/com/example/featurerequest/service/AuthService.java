package com.example.featurerequest.service;

import com.example.featurerequest.dto.AuthResponse;
import com.example.featurerequest.dto.LoginRequest;
import com.example.featurerequest.dto.RegisterRequest;
import com.example.featurerequest.dto.UserResponseDto;
import com.example.featurerequest.enums.Role;
import com.example.featurerequest.exception.DuplicateEmailException;
import com.example.featurerequest.exception.ForbiddenException;
import com.example.featurerequest.exception.UnauthorizedException;
import com.example.featurerequest.model.User;
import com.example.featurerequest.repository.UserRepository;
import com.example.featurerequest.security.JwtService;
import com.example.featurerequest.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserService userService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            UserService userService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateEmailException("An account with this email already exists");
        }

        Instant now = Instant.now();
        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.USER);
        user.setActive(true);
        user.setLastLoginAt(now);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        user.setVersion(0);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), userService.toDto(saved));
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        if (!user.isActive()) {
            throw new ForbiddenException("User account is deactivated");
        }

        Instant now = Instant.now();
        user.setLastLoginAt(now);
        user.setUpdatedAt(now);
        user.setVersion(user.getVersion() + 1);
        User updated = userRepository.save(user);

        String token = jwtService.generateToken(updated);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), userService.toDto(updated));
    }

    public UserResponseDto getCurrentUser(UserPrincipal principal) {
        return userService.findById(principal.getId());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
