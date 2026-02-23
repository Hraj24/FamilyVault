package com.familyvault.family;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FamilyMemberRepository extends JpaRepository<FamilyMember, UUID> {

    List<FamilyMember> findByUserId(UUID userId);

    List<FamilyMember> findByFamilyId(UUID familyId);

    Optional<FamilyMember> findByUserIdAndFamilyId(UUID userId, UUID familyId);

    boolean existsByUserIdAndFamilyId(UUID userId, UUID familyId);

    Optional<FamilyMember> findByInvitedEmailAndFamilyId(String email, UUID familyId);

    List<FamilyMember> findByFamilyIdAndRole(UUID familyId, FamilyRole role);
}
