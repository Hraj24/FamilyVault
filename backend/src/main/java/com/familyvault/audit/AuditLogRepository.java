package com.familyvault.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    Page<AuditLog> findByFamilyIdOrderByTimestampDesc(UUID familyId, Pageable pageable);

    Page<AuditLog> findByUserIdOrderByTimestampDesc(UUID userId, Pageable pageable);

    Page<AuditLog> findByFamilyIdAndActionOrderByTimestampDesc(UUID familyId, AuditAction action, Pageable pageable);

    Page<AuditLog> findByFamilyIdAndTimestampBetweenOrderByTimestampDesc(
            UUID familyId, LocalDateTime start, LocalDateTime end, Pageable pageable);
}
