package com.lockr.auth.dto;

public record LoginRequest(
        String email,
        String password
) {}
