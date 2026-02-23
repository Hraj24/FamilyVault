package com.familyvault.document;

import com.familyvault.audit.AuditAction;
import com.familyvault.audit.AuditService;
import com.familyvault.common.exception.AccessDeniedException;
import com.familyvault.common.exception.BadRequestException;
import com.familyvault.common.exception.ResourceNotFoundException;
import com.familyvault.family.FamilyMember;
import com.familyvault.family.FamilyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentService {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "application/pdf",
            "image/png", "image/jpeg", "image/jpg",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "image/tiff");

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

    private final DocumentRepository documentRepository;
    private final S3StorageService s3StorageService;
    private final EncryptionService encryptionService;
    private final FamilyService familyService;
    private final AuditService auditService;

    @Transactional
    public DocumentDTO uploadDocument(UUID familyId, UUID userId, MultipartFile file,
            DocumentCategory category, String description,
            LocalDate expiryDate) {
        // Validate access
        FamilyMember member = familyService.validateMemberAccess(userId, familyId);
        if (!member.isCanUpload()) {
            throw new AccessDeniedException("You don't have upload permission");
        }

        // Validate file
        if (file.isEmpty()) {
            throw new BadRequestException("File cannot be empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("File size exceeds 10MB limit");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new BadRequestException("File type not allowed. Supported: PDF, PNG, JPG, DOCX, TIFF");
        }

        try {
            // Generate per-document encryption key
            String docKey = encryptionService.generateDocumentKey();
            String encryptedKey = encryptionService.encryptDocumentKey(docKey);

            // Encrypt file content
            byte[] fileBytes = file.getBytes();
            byte[] encryptedBytes = encryptionService.encrypt(fileBytes, docKey);

            // Generate S3 key
            String s3Key = String.format("families/%s/documents/%s/%s",
                    familyId, UUID.randomUUID(), file.getOriginalFilename());

            // Upload to S3
            s3StorageService.uploadFile(s3Key, encryptedBytes, "application/octet-stream");

            // Save metadata
            Document doc = Document.builder()
                    .family(member.getFamily())
                    .uploadedBy(userId)
                    .fileName(UUID.randomUUID().toString())
                    .originalFileName(file.getOriginalFilename())
                    .contentType(contentType)
                    .fileSize(file.getSize())
                    .s3Key(s3Key)
                    .encryptionIv(encryptedKey)
                    .category(category)
                    .description(description)
                    .expiryDate(expiryDate)
                    .build();

            doc = documentRepository.save(doc);

            auditService.log(userId, familyId, AuditAction.DOCUMENT_UPLOADED,
                    "Document", doc.getId(),
                    "Uploaded: " + file.getOriginalFilename());

            return toDTO(doc);
        } catch (Exception e) {
            log.error("Failed to upload document", e);
            throw new RuntimeException("Failed to upload document: " + e.getMessage(), e);
        }
    }

    public DocumentDTO getDocument(UUID documentId, UUID userId) {
        Document doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", documentId));

        if (doc.isDeleted()) {
            throw new ResourceNotFoundException("Document", "id", documentId);
        }

        familyService.validateMemberAccess(userId, doc.getFamily().getId());

        auditService.log(userId, doc.getFamily().getId(), AuditAction.DOCUMENT_VIEWED,
                "Document", documentId, "Viewed: " + doc.getOriginalFileName());

        return toDTO(doc);
    }

    public byte[] downloadDocument(UUID documentId, UUID userId) {
        Document doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", documentId));

        if (doc.isDeleted()) {
            throw new ResourceNotFoundException("Document", "id", documentId);
        }

        familyService.validateMemberAccess(userId, doc.getFamily().getId());

        try {
            byte[] encryptedBytes = s3StorageService.downloadFile(doc.getS3Key());
            String docKey = encryptionService.decryptDocumentKey(doc.getEncryptionIv());
            byte[] decryptedBytes = encryptionService.decrypt(encryptedBytes, docKey);

            auditService.log(userId, doc.getFamily().getId(), AuditAction.DOCUMENT_DOWNLOADED,
                    "Document", documentId, "Downloaded: " + doc.getOriginalFileName());

            return decryptedBytes;
        } catch (Exception e) {
            log.error("Failed to download document", e);
            throw new RuntimeException("Failed to download document", e);
        }
    }

    public Page<DocumentDTO> getDocumentsByFamily(UUID familyId, UUID userId, Pageable pageable) {
        familyService.validateMemberAccess(userId, familyId);
        return documentRepository.findByFamilyIdAndDeletedFalse(familyId, pageable)
                .map(this::toDTO);
    }

    public Page<DocumentDTO> getDocumentsByCategory(UUID familyId, DocumentCategory category,
            UUID userId, Pageable pageable) {
        familyService.validateMemberAccess(userId, familyId);
        return documentRepository.findByFamilyIdAndCategoryAndDeletedFalse(familyId, category, pageable)
                .map(this::toDTO);
    }

    @Transactional
    public void deleteDocument(UUID documentId, UUID userId) {
        Document doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", documentId));

        FamilyMember member = familyService.validateMemberAccess(userId, doc.getFamily().getId());
        if (!member.isCanDelete() && !doc.getUploadedBy().equals(userId)) {
            throw new AccessDeniedException("You don't have permission to delete this document");
        }

        doc.setDeleted(true);
        documentRepository.save(doc);

        auditService.log(userId, doc.getFamily().getId(), AuditAction.DOCUMENT_DELETED,
                "Document", documentId, "Deleted: " + doc.getOriginalFileName());
    }

    private DocumentDTO toDTO(Document doc) {
        return DocumentDTO.builder()
                .id(doc.getId())
                .familyId(doc.getFamily().getId())
                .uploadedBy(doc.getUploadedBy())
                .fileName(doc.getFileName())
                .originalFileName(doc.getOriginalFileName())
                .contentType(doc.getContentType())
                .fileSize(doc.getFileSize())
                .category(doc.getCategory())
                .ocrText(doc.getOcrText())
                .ocrMetadata(doc.getOcrMetadata())
                .tags(doc.getTags())
                .expiryDate(doc.getExpiryDate())
                .description(doc.getDescription())
                .createdAt(doc.getCreatedAt())
                .updatedAt(doc.getUpdatedAt())
                .build();
    }
}
