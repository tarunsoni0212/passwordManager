package com.lockr.vault;

import com.lockr.vault.dto.VaultItemRequest;
import com.lockr.vault.dto.VaultItemResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class VaultService {

    private final VaultRepository vaultRepository;
    private final VaultSyncService vaultSyncService;

    public VaultService(VaultRepository vaultRepository, VaultSyncService vaultSyncService) {
        this.vaultRepository = vaultRepository;
        this.vaultSyncService = vaultSyncService;
    }

    public List<VaultItemResponse> getAll(UUID userId) {
        return vaultRepository.findByUserId(userId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public VaultItemResponse create(UUID userId, VaultItemRequest req) {
        VaultItem item = VaultItem.builder()
                .userId(userId)
                .title(req.title())
                .encryptedData(req.encryptedData())
                .iv(req.iv())
                .category(req.category())
                .build();

        item = vaultRepository.save(item);
        vaultSyncService.notifyVaultUpdate(userId, "CREATED");
        return toResponse(item);
    }

    public VaultItemResponse update(UUID userId, UUID itemId, VaultItemRequest req) {
        VaultItem item = vaultRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vault item not found"));

        if (!item.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        item.setTitle(req.title());
        item.setEncryptedData(req.encryptedData());
        item.setIv(req.iv());
        item.setCategory(req.category());
        item.setUpdatedAt(Instant.now());

        item = vaultRepository.save(item);
        vaultSyncService.notifyVaultUpdate(userId, "UPDATED");
        return toResponse(item);
    }

    public void delete(UUID userId, UUID itemId) {
        VaultItem item = vaultRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vault item not found"));

        if (!item.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        vaultRepository.delete(item);
        vaultSyncService.notifyVaultUpdate(userId, "DELETED");
    }

    private VaultItemResponse toResponse(VaultItem item) {
        return new VaultItemResponse(
                item.getId().toString(),
                item.getTitle(),
                item.getEncryptedData(),
                item.getIv(),
                item.getCategory(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
