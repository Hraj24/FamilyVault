package com.familyvault.family;

import com.familyvault.user.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/family")
@RequiredArgsConstructor
public class FamilyController {

    private final FamilyService familyService;

    @PostMapping("/create")
    public ResponseEntity<FamilyDTO> createFamily(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        String name = request.get("name");
        String description = request.get("description");
        FamilyDTO family = familyService.createFamily(name, description, user.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(family);
    }

    @PostMapping("/invite")
    public ResponseEntity<FamilyMemberDTO> inviteMember(
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        UUID familyId = UUID.fromString(request.get("familyId"));
        String email = request.get("email");
        FamilyRole role = FamilyRole.valueOf(request.get("role").toUpperCase());
        FamilyMemberDTO member = familyService.inviteMember(familyId, email, role, user.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(member);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FamilyDTO> getFamily(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {
        FamilyDTO family = familyService.getFamily(id, user.getId());
        return ResponseEntity.ok(family);
    }

    @GetMapping("/my-families")
    public ResponseEntity<List<FamilyDTO>> getMyFamilies(
            @AuthenticationPrincipal User user) {
        List<FamilyDTO> families = familyService.getUserFamilies(user.getId());
        return ResponseEntity.ok(families);
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<Void> changeRole(
            @PathVariable UUID id,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {
        UUID targetUserId = UUID.fromString(request.get("userId"));
        FamilyRole newRole = FamilyRole.valueOf(request.get("role").toUpperCase());
        familyService.changeRole(id, targetUserId, newRole, user.getId());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}/member/{userId}")
    public ResponseEntity<Void> removeMember(
            @PathVariable UUID id,
            @PathVariable UUID userId,
            @AuthenticationPrincipal User currentUser) {
        familyService.removeMember(id, userId, currentUser.getId());
        return ResponseEntity.noContent().build();
    }
}
