package com.example.featurerequest.service;

import com.example.featurerequest.dto.CreateFeatureRequestDto;
import com.example.featurerequest.dto.FeatureRequestResponseDto;
import com.example.featurerequest.dto.UpdateFeatureRequestDto;
import com.example.featurerequest.dto.UpdateStatusDto;
import com.example.featurerequest.dto.UpdateVisibilityDto;
import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Role;
import com.example.featurerequest.enums.Visibility;
import com.example.featurerequest.exception.BadRequestException;
import com.example.featurerequest.exception.DuplicateTitleException;
import com.example.featurerequest.exception.ForbiddenException;
import com.example.featurerequest.model.FeatureRequest;
import com.example.featurerequest.model.User;
import com.example.featurerequest.repository.FeatureRequestRepository;
import com.example.featurerequest.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FeatureRequestServiceTest {

    @Mock
    private FeatureRequestRepository featureRequestRepository;

    @Mock
    private UserService userService;

    private RequestNumberService requestNumberService;
    private FeatureRequestService featureRequestService;

    private User regularUser;
    private User adminUser;
    private UserPrincipal userPrincipal;
    private UserPrincipal adminPrincipal;

    @BeforeEach
    void setUp() {
        requestNumberService = new RequestNumberService();
        featureRequestService = new FeatureRequestService(
                featureRequestRepository, userService, requestNumberService);

        regularUser = new User();
        regularUser.setId("user-1");
        regularUser.setName("Asha Nair");
        regularUser.setEmail("asha@example.com");
        regularUser.setRole(Role.USER);
        regularUser.setActive(true);
        userPrincipal = new UserPrincipal(regularUser);

        adminUser = new User();
        adminUser.setId("admin-1");
        adminUser.setName("Priya Sharma");
        adminUser.setEmail("admin@example.com");
        adminUser.setRole(Role.ADMIN);
        adminUser.setActive(true);
        adminPrincipal = new UserPrincipal(adminUser);
    }

    @Test
    void createPersistsFeatureRequestWithNormalizedTitle() {
        when(userService.findUser("user-1")).thenReturn(regularUser);
        when(featureRequestRepository.existsByNormalizedTitle("dark mode support")).thenReturn(false);
        when(featureRequestRepository.save(any(FeatureRequest.class))).thenAnswer(inv -> {
            FeatureRequest saved = inv.getArgument(0);
            saved.setId("fr-1");
            return saved;
        });

        FeatureRequestResponseDto response = featureRequestService.create(
                new CreateFeatureRequestDto("  Dark   Mode   Support ", "Add a dark theme option across dashboards"),
                userPrincipal);

        assertThat(response.id()).isEqualTo("fr-1");
        assertThat(response.title()).isEqualTo("Dark Mode Support");
        assertThat(response.status()).isEqualTo(FeatureStatus.PENDING);
        assertThat(response.visibility()).isEqualTo(Visibility.PUBLIC);
        assertThat(response.createdBy().userId()).isEqualTo("user-1");
    }

    @Test
    void createRejectsDuplicateTitleCaseInsensitively() {
        when(userService.findUser("user-1")).thenReturn(regularUser);
        when(featureRequestRepository.existsByNormalizedTitle("dark mode support")).thenReturn(true);

        assertThatThrownBy(() -> featureRequestService.create(
                new CreateFeatureRequestDto("  DARK   mode  support ", "Duplicate title test"),
                userPrincipal))
                .isInstanceOf(DuplicateTitleException.class);
    }

    @Test
    void listRestrictsUserToOwnRequestsAndAllowsAdminAll() {
        FeatureRequest req = new FeatureRequest();
        req.setId("fr-1");
        req.setTitle("Export CSV");
        req.setStatus(FeatureStatus.PENDING);
        req.setVisibility(Visibility.PUBLIC);
        req.setCreatedBy(new FeatureRequest.UserSnapshot("user-1", "Asha Nair", "asha@example.com"));

        when(featureRequestRepository.findByCreatedByUserId(eq("user-1"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(req)));
        when(featureRequestRepository.findAll(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(req)));

        Page<FeatureRequestResponseDto> userPage = featureRequestService.list(userPrincipal, null, null, 0, 10);
        Page<FeatureRequestResponseDto> adminPage = featureRequestService.list(adminPrincipal, null, null, 0, 10);

        assertThat(userPage.getTotalElements()).isEqualTo(1);
        assertThat(adminPage.getTotalElements()).isEqualTo(1);
        verify(featureRequestRepository).findByCreatedByUserId(eq("user-1"), any(Pageable.class));
        verify(featureRequestRepository).findAll(any(Pageable.class));
    }

    @Test
    void findByIdBlocksOtherUserButAllowsAdmin() {
        FeatureRequest req = new FeatureRequest();
        req.setId("fr-1");
        req.setTitle("Export CSV");
        req.setCreatedBy(new FeatureRequest.UserSnapshot("other-user", "Karthik", "karthik@example.com"));

        when(featureRequestRepository.findById("fr-1")).thenReturn(Optional.of(req));

        assertThatThrownBy(() -> featureRequestService.findById("fr-1", userPrincipal))
                .isInstanceOf(ForbiddenException.class);

        FeatureRequestResponseDto dto = featureRequestService.findById("fr-1", adminPrincipal);
        assertThat(dto.id()).isEqualTo("fr-1");
    }

    @Test
    void updateOwnRequestEnforcesPendingStateAndUniqueTitle() {
        FeatureRequest req = new FeatureRequest();
        req.setId("fr-1");
        req.setTitle("Old Title");
        req.setNormalizedTitle("old title");
        req.setStatus(FeatureStatus.PENDING);
        req.setCreatedBy(new FeatureRequest.UserSnapshot("user-1", "Asha Nair", "asha@example.com"));

        when(featureRequestRepository.findById("fr-1")).thenReturn(Optional.of(req));
        when(featureRequestRepository.existsByNormalizedTitleAndIdNot("existing title", "fr-1")).thenReturn(true);

        assertThatThrownBy(() -> featureRequestService.updateOwnRequest(
                "fr-1",
                new UpdateFeatureRequestDto("Existing Title", "Updated description here"),
                userPrincipal))
                .isInstanceOf(DuplicateTitleException.class);

        req.setStatus(FeatureStatus.PLANNED);
        assertThatThrownBy(() -> featureRequestService.updateOwnRequest(
                "fr-1",
                new UpdateFeatureRequestDto("New Title", "Updated description here"),
                userPrincipal))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void adminCanUpdateStatusAndVisibilityWhileUserIsForbidden() {
        FeatureRequest req = new FeatureRequest();
        req.setId("fr-1");
        req.setTitle("Audit Log");
        req.setStatus(FeatureStatus.PENDING);
        req.setVisibility(Visibility.PUBLIC);
        req.setCreatedBy(new FeatureRequest.UserSnapshot("user-1", "Asha Nair", "asha@example.com"));

        assertThatThrownBy(() -> featureRequestService.updateStatus(
                "fr-1", new UpdateStatusDto(FeatureStatus.PLANNED, "Scheduled"), userPrincipal))
                .isInstanceOf(ForbiddenException.class);

        when(featureRequestRepository.findById("fr-1")).thenReturn(Optional.of(req));
        when(userService.findUser("admin-1")).thenReturn(adminUser);
        when(featureRequestRepository.save(any(FeatureRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        FeatureRequestResponseDto statusUpdated = featureRequestService.updateStatus(
                "fr-1", new UpdateStatusDto(FeatureStatus.PLANNED, "Scheduled for Q3"), adminPrincipal);
        assertThat(statusUpdated.status()).isEqualTo(FeatureStatus.PLANNED);
        assertThat(statusUpdated.adminRemarks()).isEqualTo("Scheduled for Q3");

        FeatureRequestResponseDto visibilityUpdated = featureRequestService.updateVisibility(
                "fr-1", new UpdateVisibilityDto(Visibility.HIDDEN, "Internal review"), adminPrincipal);
        assertThat(visibilityUpdated.visibility()).isEqualTo(Visibility.HIDDEN);
    }
}
