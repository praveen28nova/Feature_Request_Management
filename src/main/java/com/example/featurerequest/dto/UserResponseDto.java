package com.example.featurerequest.dto;

import com.example.featurerequest.enums.Role;

import java.time.Instant;

public record UserResponseDto(
        String id,
        String name,
        String email,
        Role role,
        boolean active,
        Instant lastLoginAt,
        Instant createdAt
) {}
