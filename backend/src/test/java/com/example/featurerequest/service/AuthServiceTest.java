package com.example.featurerequest.service;

import com.example.featurerequest.dto.AuthResponse;
import com.example.featurerequest.dto.LoginRequest;
import com.example.featurerequest.dto.RegisterRequest;
import com.example.featurerequest.enums.Role;
import com.example.featurerequest.exception.DuplicateEmailException;
import com.example.featurerequest.exception.ForbiddenException;
import com.example.featurerequest.exception.UnauthorizedException;
import com.example.featurerequest.model.User;
import com.example.featurerequest.repository.UserRepository;
import com.example.featurerequest.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Spy
    private JwtService jwtService = new JwtService(
            "test-jwt-secret-key-for-unit-tests-must-be-at-least-32-bytes",
            3600000L);

    @InjectMocks
    private UserService userService;

    @Test
    void registerCreatesUserWithRoleUserAndReturnsJwt() {
        AuthService authService = new AuthService(userRepository, passwordEncoder, jwtService, userService);
        RegisterRequest request = new RegisterRequest(" Asha Nair ", " Asha@Example.com ", "StrongPass123");

        when(userRepository.existsByEmailIgnoreCase("asha@example.com")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123")).thenReturn("$2a$10$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("user-1");
            return u;
        });

        AuthResponse response = authService.register(request);

        assertThat(response.token()).isNotBlank();
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.user().email()).isEqualTo("asha@example.com");
        assertThat(response.user().name()).isEqualTo("Asha Nair");
        assertThat(response.user().role()).isEqualTo(Role.USER);
        assertThat(jwtService.isTokenValid(response.token())).isTrue();
        assertThat(jwtService.extractUserId(response.token())).isEqualTo("user-1");
    }

    @Test
    void registerRejectsDuplicateEmail() {
        AuthService authService = new AuthService(userRepository, passwordEncoder, jwtService, userService);
        RegisterRequest request = new RegisterRequest("Asha", "asha@example.com", "StrongPass123");

        when(userRepository.existsByEmailIgnoreCase("asha@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(DuplicateEmailException.class);
    }

    @Test
    void loginRejectsBadPasswordAndInactiveUser() {
        AuthService authService = new AuthService(userRepository, passwordEncoder, jwtService, userService);

        User activeUser = new User();
        activeUser.setId("user-1");
        activeUser.setEmail("asha@example.com");
        activeUser.setPasswordHash("hashed");
        activeUser.setRole(Role.USER);
        activeUser.setActive(true);

        when(userRepository.findByEmailIgnoreCase("asha@example.com")).thenReturn(Optional.of(activeUser));
        when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("asha@example.com", "wrong")))
                .isInstanceOf(UnauthorizedException.class);

        activeUser.setActive(false);
        when(passwordEncoder.matches("correct", "hashed")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(new LoginRequest("asha@example.com", "correct")))
                .isInstanceOf(ForbiddenException.class);
    }
}
