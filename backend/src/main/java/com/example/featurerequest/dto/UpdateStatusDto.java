package com.example.featurerequest.dto;

import com.example.featurerequest.enums.FeatureStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateStatusDto(
        @NotNull(message = "Status is required")
        FeatureStatus status,

        @Size(max = 500, message = "Admin remarks cannot exceed 500 characters")
        String adminRemarks
) {}
