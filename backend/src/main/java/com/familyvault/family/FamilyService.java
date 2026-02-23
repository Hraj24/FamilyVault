package com.familyvault.family;

import com.familyvault.audit.AuditAction;
import com.familyvault.audit.AuditService;
import com.familyvault.common.exception.AccessDeniedException;
import com.familyvault.common.exception.BadRequestException;
import com.familyvault.common.exception.ResourceNotFoundException;
import com.familyvault.user.User;
import com.familyvault.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FamilyService {

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Transactional
    public FamilyDTO createFamily(String name, String description, UUID creatorId) {
        String uniqueCode = generateUniqueCode();

        Family family = Family.builder()
                .name(name)
                .description(description)
                .uniqueCode(uniqueCode)
                .createdBy(creatorId)
                .build();

        family = familyRepository.save(family);

        // Creator becomes Admin
        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", creatorId));

        FamilyMember member = FamilyMember.builder()
                .user(creator)
                .family(family)
                .role(FamilyRole.ADMIN)
                .canUpload(true)
                .canDelete(true)
                .canManageMembers(true)
                .invitationAccepted(true)
                .build();

        familyMemberRepository.save(member);

        auditService.log(creatorId, family.getId(), AuditAction.FAMILY_CREATED,
                "Family", family.getId(), "Family created: " + name);

        return toDTO(family, List.of(member));
    }

    @Transactional
    public FamilyMemberDTO inviteMember(UUID familyId, String email, FamilyRole role, UUID inviterId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family", "id", familyId));

        validateAdminAccess(inviterId, familyId);

        // Check if already a member
        if (familyMemberRepository.findByInvitedEmailAndFamilyId(email.toLowerCase(), familyId).isPresent()) {
            throw new BadRequestException("User is already invited to this family");
        }

        // Check if user exists
        User user = userRepository.findByEmail(email.toLowerCase()).orElse(null);

        FamilyMember member = FamilyMember.builder()
                .user(user)
                .family(family)
                .role(role)
                .invitedEmail(email.toLowerCase())
                .canUpload(role != FamilyRole.COLLABORATOR)
                .canDelete(role == FamilyRole.ADMIN)
                .canManageMembers(role == FamilyRole.ADMIN)
                .invitationAccepted(user != null)
                .build();

        member = familyMemberRepository.save(member);

        auditService.log(inviterId, familyId, AuditAction.MEMBER_INVITED,
                "FamilyMember", member.getId(),
                "Invited " + email + " as " + role);

        return toMemberDTO(member);
    }

    public FamilyDTO getFamily(UUID familyId, UUID userId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family", "id", familyId));

        // Verify user is a member
        familyMemberRepository.findByUserIdAndFamilyId(userId, familyId)
                .orElseThrow(() -> new AccessDeniedException("You are not a member of this family"));

        List<FamilyMember> members = familyMemberRepository.findByFamilyId(familyId);
        return toDTO(family, members);
    }

    public List<FamilyDTO> getUserFamilies(UUID userId) {
        List<FamilyMember> memberships = familyMemberRepository.findByUserId(userId);
        return memberships.stream()
                .map(m -> {
                    List<FamilyMember> members = familyMemberRepository.findByFamilyId(m.getFamily().getId());
                    return toDTO(m.getFamily(), members);
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public void changeRole(UUID familyId, UUID targetUserId, FamilyRole newRole, UUID requesterId) {
        validateAdminAccess(requesterId, familyId);

        FamilyMember member = familyMemberRepository.findByUserIdAndFamilyId(targetUserId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("FamilyMember", "userId", targetUserId));

        member.setRole(newRole);
        member.setCanUpload(newRole != FamilyRole.COLLABORATOR);
        member.setCanDelete(newRole == FamilyRole.ADMIN);
        member.setCanManageMembers(newRole == FamilyRole.ADMIN);
        familyMemberRepository.save(member);

        auditService.log(requesterId, familyId, AuditAction.MEMBER_ROLE_CHANGED,
                "FamilyMember", member.getId(), "Role changed to " + newRole);
    }

    @Transactional
    public void removeMember(UUID familyId, UUID targetUserId, UUID requesterId) {
        validateAdminAccess(requesterId, familyId);

        if (targetUserId.equals(requesterId)) {
            throw new BadRequestException("Cannot remove yourself from the family");
        }

        FamilyMember member = familyMemberRepository.findByUserIdAndFamilyId(targetUserId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("FamilyMember", "userId", targetUserId));

        familyMemberRepository.delete(member);

        auditService.log(requesterId, familyId, AuditAction.MEMBER_REMOVED,
                "FamilyMember", member.getId(), "Member removed");
    }

    public FamilyMember validateMemberAccess(UUID userId, UUID familyId) {
        return familyMemberRepository.findByUserIdAndFamilyId(userId, familyId)
                .orElseThrow(() -> new AccessDeniedException("You are not a member of this family"));
    }

    private void validateAdminAccess(UUID userId, UUID familyId) {
        FamilyMember member = validateMemberAccess(userId, familyId);
        if (member.getRole() != FamilyRole.ADMIN) {
            throw new AccessDeniedException("Only admins can perform this action");
        }
    }

    private String generateUniqueCode() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        SecureRandom random = new SecureRandom();
        String code;
        do {
            StringBuilder sb = new StringBuilder(8);
            for (int i = 0; i < 8; i++) {
                sb.append(chars.charAt(random.nextInt(chars.length())));
            }
            code = sb.toString();
        } while (familyRepository.existsByUniqueCode(code));
        return code;
    }

    private FamilyDTO toDTO(Family family, List<FamilyMember> members) {
        return FamilyDTO.builder()
                .id(family.getId())
                .name(family.getName())
                .description(family.getDescription())
                .uniqueCode(family.getUniqueCode())
                .createdBy(family.getCreatedBy())
                .createdAt(family.getCreatedAt())
                .members(members.stream().map(this::toMemberDTO).collect(Collectors.toList()))
                .build();
    }

    private FamilyMemberDTO toMemberDTO(FamilyMember member) {
        return FamilyMemberDTO.builder()
                .id(member.getId())
                .userId(member.getUser() != null ? member.getUser().getId() : null)
                .email(member.getUser() != null ? member.getUser().getEmail() : member.getInvitedEmail())
                .firstName(member.getUser() != null ? member.getUser().getFirstName() : null)
                .lastName(member.getUser() != null ? member.getUser().getLastName() : null)
                .role(member.getRole())
                .canUpload(member.isCanUpload())
                .canDelete(member.isCanDelete())
                .canManageMembers(member.isCanManageMembers())
                .invitationAccepted(member.isInvitationAccepted())
                .build();
    }
}
