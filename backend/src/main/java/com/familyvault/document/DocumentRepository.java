package com.familyvault.document;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface DocumentRepository extends JpaRepository<Document, UUID> {

    Page<Document> findByFamilyIdAndDeletedFalse(UUID familyId, Pageable pageable);

    Page<Document> findByFamilyIdAndCategoryAndDeletedFalse(UUID familyId, DocumentCategory category, Pageable pageable);

    List<Document> findByExpiryDateBetweenAndExpiryNotifiedFalseAndDeletedFalse(
            LocalDate start, LocalDate end);

    long countByFamilyIdAndDeletedFalse(UUID familyId);
}
