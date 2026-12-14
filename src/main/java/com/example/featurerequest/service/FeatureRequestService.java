package com.example.featurerequest.service;

import com.example.featurerequest.dto.AdminManageFeatureRequestDto;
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
import com.example.featurerequest.exception.ResourceNotFoundException;
import com.example.featurerequest.model.FeatureRequest;
import com.example.featurerequest.model.User;
import com.example.featurerequest.repository.FeatureRequestRepository;
import com.example.featurerequest.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Locale;

@Service
public class FeatureRequestService {

    private final FeatureRequestRepository featureRequestRepository;
    private final UserService userService;
    private final RequestNumberService requestNumberService;

    public FeatureRequestService(
            FeatureRequestRepository featureRequestRepository,
            UserService userService,
            RequestNumberService requestNumberService) {
        this.featureRequestRepository = featureRequestRepository;
        this.userService = userService;
        this.requestNumberService = requestNumberService;
    }

    public FeatureRequestResponseDto create(CreateFeatureRequestDto dto, UserPrincipal principal) {
        User creator = userService.findUser(principal.getId());
        if (!creator.isActive()) {
            throw new ForbiddenException("User account is deactivated");
        }

        String cleanTitle = cleanTitle(dto.title());
        String normalizedTitle = normalizeTitle(cleanTitle);

        if (featureRequestRepository.existsByNormalizedTitle(normalizedTitle)) {
            throw new DuplicateTitleException("A feature request with this title already exists");
        }

        Instant now = Instant.now();
        FeatureRequest.UserSnapshot actorSnapshot = toSnapshot(creator);

        FeatureRequest featureRequest = new FeatureRequest();
        featureRequest.setRequestNo(requestNumberService.next());
        featureRequest.setTitle(cleanTitle);
        featureRequest.setNormalizedTitle(normalizedTitle);
        featureRequest.setDescription(dto.description().trim());
        featureRequest.setStatus(FeatureStatus.PENDING);
        featureRequest.setVisibility(Visibility.PUBLIC);
        featureRequest.setCreatedBy(actorSnapshot);
        featureRequest.setUpdatedBy(actorSnapshot);
        featureRequest.setCreatedAt(now);
        featureRequest.setUpdatedAt(now);
        featureRequest.setVersion(0);

        return toDto(featureRequestRepository.save(featureRequest));
    }

    public Page<FeatureRequestResponseDto> list(
            UserPrincipal principal,
            FeatureStatus status,
            Visibility visibility,
            int page,
            int size) {
        Pageable pageable = buildPageable(page, size);

        if (principal.getRole() == Role.ADMIN) {
            Page<FeatureRequest> results;
            if (status != null && visibility != null) {
                results = featureRequestRepository.findByStatusAndVisibility(status, visibility, pageable);
            } else if (status != null) {
                results = featureRequestRepository.findByStatus(status, pageable);
            } else if (visibility != null) {
                results = featureRequestRepository.findByVisibility(visibility, pageable);
            } else {
                results = featureRequestRepository.findAll(pageable);
            }
            return results.map(this::toDto);
        }

        // Standard USER role only views their own submitted feature requests.
        Page<FeatureRequest> ownRequests = status != null
                ? featureRequestRepository.findByCreatedByUserIdAndStatus(principal.getId(), status, pageable)
                : featureRequestRepository.findByCreatedByUserId(principal.getId(), pageable);
        return ownRequests.map(this::toDto);
    }

    public Page<FeatureRequestResponseDto> listPublic(FeatureStatus status, int page, int size) {
        Pageable pageable = buildPageable(page, size);
        Page<FeatureRequest> results = status != null
                ? featureRequestRepository.findByStatusAndVisibility(status, Visibility.PUBLIC, pageable)
                : featureRequestRepository.findByVisibility(Visibility.PUBLIC, pageable);
        return results.map(this::toDto);
    }

    public FeatureRequestResponseDto findById(String id, UserPrincipal principal) {
        FeatureRequest featureRequest = getEntity(id);
        if (principal.getRole() != Role.ADMIN && !isOwner(featureRequest, principal.getId())) {
            throw new ForbiddenException("You do not have permission to view this feature request");
        }
        return toDto(featureRequest);
    }

    public FeatureRequestResponseDto updateOwnRequest(
            String id,
            UpdateFeatureRequestDto dto,
            UserPrincipal principal) {
        FeatureRequest featureRequest = getEntity(id);
        if (!isOwner(featureRequest, principal.getId())) {
            throw new ForbiddenException("Only the creator can edit this feature request");
        }
        if (featureRequest.getStatus() != FeatureStatus.PENDING) {
            throw new BadRequestException("Only PENDING feature requests can be edited");
        }

        String cleanTitle = cleanTitle(dto.title());
        String normalizedTitle = normalizeTitle(cleanTitle);

        if (featureRequestRepository.existsByNormalizedTitleAndIdNot(normalizedTitle, id)) {
            throw new DuplicateTitleException("A feature request with this title already exists");
        }

        User actor = userService.findUser(principal.getId());
        featureRequest.setTitle(cleanTitle);
        featureRequest.setNormalizedTitle(normalizedTitle);
        featureRequest.setDescription(dto.description().trim());
        featureRequest.setUpdatedBy(toSnapshot(actor));
        featureRequest.setUpdatedAt(Instant.now());
        featureRequest.setVersion(featureRequest.getVersion() + 1);

        return toDto(featureRequestRepository.save(featureRequest));
    }

    public FeatureRequestResponseDto updateStatus(String id, UpdateStatusDto dto, UserPrincipal adminPrincipal) {
        requireAdmin(adminPrincipal);
        FeatureRequest featureRequest = getEntity(id);
        User admin = userService.findUser(adminPrincipal.getId());

        featureRequest.setStatus(dto.status());
        if (dto.adminRemarks() != null) {
            featureRequest.setAdminRemarks(dto.adminRemarks().trim());
        }
        featureRequest.setUpdatedBy(toSnapshot(admin));
        featureRequest.setUpdatedAt(Instant.now());
        featureRequest.setVersion(featureRequest.getVersion() + 1);

        return toDto(featureRequestRepository.save(featureRequest));
    }

    public FeatureRequestResponseDto updateVisibility(
            String id,
            UpdateVisibilityDto dto,
            UserPrincipal adminPrincipal) {
        requireAdmin(adminPrincipal);
        FeatureRequest featureRequest = getEntity(id);
        User admin = userService.findUser(adminPrincipal.getId());

        featureRequest.setVisibility(dto.visibility());
        if (dto.adminRemarks() != null) {
            featureRequest.setAdminRemarks(dto.adminRemarks().trim());
        }
        featureRequest.setUpdatedBy(toSnapshot(admin));
        featureRequest.setUpdatedAt(Instant.now());
        featureRequest.setVersion(featureRequest.getVersion() + 1);

        return toDto(featureRequestRepository.save(featureRequest));
    }

    public FeatureRequestResponseDto manageRequest(
            String id,
            AdminManageFeatureRequestDto dto,
            UserPrincipal adminPrincipal) {
        requireAdmin(adminPrincipal);
        if (dto.status() == null && dto.visibility() == null && dto.adminRemarks() == null) {
            throw new BadRequestException("At least one of status, visibility, or adminRemarks must be provided");
        }

        FeatureRequest featureRequest = getEntity(id);
        User admin = userService.findUser(adminPrincipal.getId());

        if (dto.status() != null) {
            featureRequest.setStatus(dto.status());
        }
        if (dto.visibility() != null) {
            featureRequest.setVisibility(dto.visibility());
        }
        if (dto.adminRemarks() != null) {
            featureRequest.setAdminRemarks(dto.adminRemarks().trim());
        }
        featureRequest.setUpdatedBy(toSnapshot(admin));
        featureRequest.setUpdatedAt(Instant.now());
        featureRequest.setVersion(featureRequest.getVersion() + 1);

        return toDto(featureRequestRepository.save(featureRequest));
    }

    public void delete(String id, UserPrincipal principal) {
        FeatureRequest featureRequest = getEntity(id);
        boolean admin = principal.getRole() == Role.ADMIN;
        boolean owner = isOwner(featureRequest, principal.getId());

        if (!admin && !owner) {
            throw new ForbiddenException("You do not have permission to delete this feature request");
        }
        if (!admin && featureRequest.getStatus() != FeatureStatus.PENDING) {
            throw new BadRequestException("Only PENDING feature requests can be deleted by their creator");
        }

        featureRequestRepository.delete(featureRequest);
    }

    private FeatureRequest getEntity(String id) {
        return featureRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Feature request not found"));
    }

    private void requireAdmin(UserPrincipal principal) {
        if (principal.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Admin role is required for this action");
        }
    }

    private boolean isOwner(FeatureRequest featureRequest, String userId) {
        return featureRequest.getCreatedBy() != null
                && userId.equals(featureRequest.getCreatedBy().getUserId());
    }

    private Pageable buildPageable(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        return PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    private String cleanTitle(String rawTitle) {
        return rawTitle.trim().replaceAll("\\s+", " ");
    }

    private String normalizeTitle(String cleanTitle) {
        return cleanTitle.toLowerCase(Locale.ROOT);
    }

    private FeatureRequest.UserSnapshot toSnapshot(User user) {
        return new FeatureRequest.UserSnapshot(user.getId(), user.getName(), user.getEmail());
    }

    public FeatureRequestResponseDto toDto(FeatureRequest entity) {
        return new FeatureRequestResponseDto(
                entity.getId(),
                entity.getRequestNo(),
                entity.getTitle(),
                entity.getDescription(),
                entity.getStatus(),
                entity.getVisibility(),
                entity.getAdminRemarks(),
                toSnapshotDto(entity.getCreatedBy()),
                toSnapshotDto(entity.getUpdatedBy()),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getVersion()
        );
    }

    private FeatureRequestResponseDto.UserSnapshotDto toSnapshotDto(FeatureRequest.UserSnapshot snapshot) {
        if (snapshot == null) {
            return null;
        }
        return new FeatureRequestResponseDto.UserSnapshotDto(
                snapshot.getUserId(),
                snapshot.getName(),
                snapshot.getEmail()
        );
    }
}
