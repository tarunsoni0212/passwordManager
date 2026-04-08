package com.lockr.vault;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
public class VaultSyncService {

    private final SimpMessagingTemplate messagingTemplate;

    public VaultSyncService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyVaultUpdate(UUID userId, String action) {
        Map<String, String> payload = Map.of(
                "action", action,
                "userId", userId.toString(),
                "timestamp", Instant.now().toString()
        );
        messagingTemplate.convertAndSend("/topic/vault/" + userId, payload);
    }
}
