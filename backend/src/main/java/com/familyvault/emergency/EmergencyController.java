package com.familyvault.emergency;

import com.familyvault.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/emergency")
@RequiredArgsConstructor
public class EmergencyController {

    private final EmergencyService emergencyService;

    @PostMapping("/configure")
    public ResponseEntity<EmergencyConfigDTO> configure(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        UUID familyId = UUID.fromString(request.get("familyId"));
        EmergencyConfigDTO config = emergencyService.configureEmergency(
                familyId, user.getId(),
                request.get("nomineeName"),
                request.get("nomineeEmail"),
                request.get("nomineePhone"));
        return ResponseEntity.ok(config);
    }

    @GetMapping("/config/{familyId}")
    public ResponseEntity<EmergencyConfigDTO> getConfig(
            @PathVariable UUID familyId,
            @AuthenticationPrincipal User user) {
        EmergencyConfigDTO config = emergencyService.getConfig(familyId, user.getId());
        return ResponseEntity.ok(config);
    }

    @PostMapping("/checkin")
    public ResponseEntity<Map<String, String>> checkin(@AuthenticationPrincipal User user) {
        emergencyService.checkin(user.getId());
        return ResponseEntity.ok(Map.of("message", "Check-in successful"));
    }

    @PostMapping("/approve")
    public ResponseEntity<Map<String, String>> approveAccess(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        UUID familyId = UUID.fromString(request.get("familyId"));
        boolean isFirst = Boolean.parseBoolean(request.getOrDefault("isFirstApproval", "true"));
        emergencyService.approveAccess(familyId, user.getId(), isFirst);
        return ResponseEntity.ok(Map.of("message", "Approval recorded"));
    }

    @PostMapping("/trigger")
    public ResponseEntity<Map<String, String>> triggerCheck(@AuthenticationPrincipal User user) {
        emergencyService.checkInactivity();
        return ResponseEntity.ok(Map.of("message", "Inactivity check triggered"));
    }
}
