package com.example.featurerequest.dto;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresInMs,
        UserResponseDto user
) {}
