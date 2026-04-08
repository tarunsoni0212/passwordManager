package com.lockr.auth.dto;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        String email,
        String userId
) {}
