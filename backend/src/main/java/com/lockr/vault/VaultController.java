package com.lockr.vault;

import com.lockr.user.User;
import com.lockr.vault.dto.VaultItemRequest;
import com.lockr.vault.dto.VaultItemResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/vault")
public class VaultController {

    private final VaultService vaultService;

    public VaultController(VaultService vaultService) {
        this.vaultService = vaultService;
    }

    @GetMapping("/")
    public ResponseEntity<List<VaultItemResponse>> getAll(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(vaultService.getAll(user.getId()));
    }

    @PostMapping("/")
    public ResponseEntity<VaultItemResponse> create(
            @AuthenticationPrincipal User user,
            @RequestBody VaultItemRequest request) {
        VaultItemResponse response = vaultService.create(user.getId(), request);
        return ResponseEntity.status(201).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<VaultItemResponse> update(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id,
            @RequestBody VaultItemRequest request) {
        VaultItemResponse response = vaultService.update(user.getId(), id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id) {
        vaultService.delete(user.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
