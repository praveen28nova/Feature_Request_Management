package com.example.featurerequest.controller;

import com.example.featurerequest.config.SecurityConfig;
import com.example.featurerequest.dto.FeatureRequestResponseDto;
import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Role;
import com.example.featurerequest.enums.Visibility;
import com.example.featurerequest.model.User;
import com.example.featurerequest.security.CustomUserDetailsService;
import com.example.featurerequest.security.JwtAuthenticationFilter;
import com.example.featurerequest.security.JwtService;
import com.example.featurerequest.security.UserPrincipal;
import com.example.featurerequest.service.FeatureRequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = FeatureRequestController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
class FeatureRequestControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private FeatureRequestService featureRequestService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @Test
    void unauthenticatedAccessReturns401() throws Exception {
        mockMvc.perform(get("/api/feature-requests"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void userCanSubmitAndViewOwnRequestsButCannotUpdateStatus() throws Exception {
        User user = buildUser("user-1", "Asha", "asha@example.com", Role.USER);
        String token = jwtService.generateToken(user);
        when(userDetailsService.loadUserById("user-1")).thenReturn(new UserPrincipal(user));

        FeatureRequestResponseDto dto = new FeatureRequestResponseDto(
                "fr-1", "FR-2026-ABC123", "Dark Mode", "Add dark theme",
                FeatureStatus.PENDING, Visibility.PUBLIC, null,
                new FeatureRequestResponseDto.UserSnapshotDto("user-1", "Asha", "asha@example.com"),
                new FeatureRequestResponseDto.UserSnapshotDto("user-1", "Asha", "asha@example.com"),
                Instant.now(), Instant.now(), 0);

        when(featureRequestService.create(any(), any())).thenReturn(dto);
        when(featureRequestService.list(any(), any(), any(), eq(0), eq(20)))
                .thenReturn(new PageImpl<>(List.of(dto)));

        mockMvc.perform(post("/api/feature-requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Dark Mode","description":"Add dark theme across all views"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("Dark Mode"));

        mockMvc.perform(get("/api/feature-requests")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].id").value("fr-1"));

        mockMvc.perform(patch("/api/feature-requests/fr-1/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PLANNED","adminRemarks":"Approved"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanUpdateStatusAndVisibility() throws Exception {
        User admin = buildUser("admin-1", "Priya", "admin@example.com", Role.ADMIN);
        String token = jwtService.generateToken(admin);
        when(userDetailsService.loadUserById("admin-1")).thenReturn(new UserPrincipal(admin));

        FeatureRequestResponseDto updated = new FeatureRequestResponseDto(
                "fr-1", "FR-2026-ABC123", "Dark Mode", "Add dark theme",
                FeatureStatus.PLANNED, Visibility.HIDDEN, "Under internal review",
                new FeatureRequestResponseDto.UserSnapshotDto("user-1", "Asha", "asha@example.com"),
                new FeatureRequestResponseDto.UserSnapshotDto("admin-1", "Priya", "admin@example.com"),
                Instant.now(), Instant.now(), 1);

        when(featureRequestService.updateStatus(eq("fr-1"), any(), any())).thenReturn(updated);
        when(featureRequestService.updateVisibility(eq("fr-1"), any(), any())).thenReturn(updated);

        mockMvc.perform(patch("/api/feature-requests/fr-1/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PLANNED","adminRemarks":"Under internal review"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PLANNED"));

        mockMvc.perform(patch("/api/feature-requests/fr-1/visibility")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"visibility":"HIDDEN"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.visibility").value("HIDDEN"));
    }

    private User buildUser(String id, String name, String email, Role role) {
        User u = new User();
        u.setId(id);
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash("hashed");
        u.setRole(role);
        u.setActive(true);
        return u;
    }
}
