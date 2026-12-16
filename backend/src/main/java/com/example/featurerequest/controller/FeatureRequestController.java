package com.example.featurerequest.controller;

import com.example.featurerequest.common.ApiResponse;
import com.example.featurerequest.dto.AdminManageFeatureRequestDto;
import com.example.featurerequest.dto.CreateFeatureRequestDto;
import com.example.featurerequest.dto.FeatureRequestResponseDto;
import com.example.featurerequest.dto.UpdateFeatureRequestDto;
import com.example.featurerequest.dto.UpdateStatusDto;
import com.example.featurerequest.dto.UpdateVisibilityDto;
import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Visibility;
import com.example.featurerequest.security.UserPrincipal;
import com.example.featurerequest.service.FeatureRequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/feature-requests")
public class FeatureRequestController {

    private final FeatureRequestService featureRequestService;

    public FeatureRequestController(FeatureRequestService featureRequestService) {
        this.featureRequestService = featureRequestService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FeatureRequestResponseDto>> create(
            @Valid @RequestBody CreateFeatureRequestDto dto,
            @AuthenticationPrincipal UserPrincipal principal) {
        FeatureRequestResponseDto created = featureRequestService.create(dto, principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Feature request submitted", created));
    }

    @GetMapping
    public ApiResponse<Page<FeatureRequestResponseDto>> findAll(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) FeatureStatus status,
            @RequestParam(required = false) Visibility visibility,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Feature requests fetched",
                featureRequestService.list(principal, status, visibility, page, size));
    }

    @GetMapping("/public")
    public ApiResponse<Page<FeatureRequestResponseDto>> findPublic(
            @RequestParam(required = false) FeatureStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Public feature requests fetched",
                featureRequestService.listPublic(status, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<FeatureRequestResponseDto> findById(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Feature request fetched", featureRequestService.findById(id, principal));
    }

    @PutMapping("/{id}")
    public ApiResponse<FeatureRequestResponseDto> updateOwnRequest(
            @PathVariable String id,
            @Valid @RequestBody UpdateFeatureRequestDto dto,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Feature request updated",
                featureRequestService.updateOwnRequest(id, dto, principal));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<FeatureRequestResponseDto> updateStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateStatusDto dto,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Feature request status updated",
                featureRequestService.updateStatus(id, dto, principal));
    }

    @PatchMapping("/{id}/visibility")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<FeatureRequestResponseDto> updateVisibility(
            @PathVariable String id,
            @Valid @RequestBody UpdateVisibilityDto dto,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Feature request visibility updated",
                featureRequestService.updateVisibility(id, dto, principal));
    }

    @PatchMapping("/{id}/manage")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<FeatureRequestResponseDto> manageRequest(
            @PathVariable String id,
            @Valid @RequestBody AdminManageFeatureRequestDto dto,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Feature request updated by admin",
                featureRequestService.manageRequest(id, dto, principal));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal) {
        featureRequestService.delete(id, principal);
        return ApiResponse.success("Feature request deleted", null);
    }
}
