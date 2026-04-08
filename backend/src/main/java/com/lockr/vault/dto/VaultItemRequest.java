package com.lockr.vault.dto;

public record VaultItemRequest(
        String title,
        String encryptedData,
        String iv,
        String category
) {}
