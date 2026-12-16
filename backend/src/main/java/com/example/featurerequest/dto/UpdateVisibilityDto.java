package com.example.featurerequest.dto;

import com.example.featurerequest.enums.Visibility;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateVisibilityDto(
        @NotNull(message = "Visibility is required")
        Visibility visibility,

        @Size(max = 500, message = "Admin remarks cannot exceed 500 characters")
        String adminRemarks
) {}
