package com.lockr.vault.dto;

import java.time.Instant;

public record VaultItemResponse(
        String id,
        String title,
        String encryptedData,
        String iv,
        String category,
        Instant createdAt,
        Instant updatedAt
) {}
