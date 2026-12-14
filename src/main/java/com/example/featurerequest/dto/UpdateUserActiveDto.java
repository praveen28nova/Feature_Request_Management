package com.example.featurerequest.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateUserActiveDto(
        @NotNull(message = "active is required")
        Boolean active
) {}
