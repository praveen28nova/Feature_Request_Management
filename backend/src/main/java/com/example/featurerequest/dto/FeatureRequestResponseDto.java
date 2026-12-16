package com.example.featurerequest.dto;

import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Visibility;

import java.time.Instant;

public record FeatureRequestResponseDto(
        String id,
        String requestNo,
        String title,
        String description,
        FeatureStatus status,
        Visibility visibility,
        String adminRemarks,
        UserSnapshotDto createdBy,
        UserSnapshotDto updatedBy,
        Instant createdAt,
        Instant updatedAt,
        int version
) {
    public record UserSnapshotDto(String userId, String name, String email) {}
}
