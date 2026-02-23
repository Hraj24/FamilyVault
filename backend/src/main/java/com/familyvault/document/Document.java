package com.familyvault.document;

import com.familyvault.common.BaseEntity;
import com.familyvault.family.Family;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Document extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @Column(name = "uploaded_by", nullable = false)
    private UUID uploadedBy;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "original_file_name", nullable = false)
    private String originalFileName;

    @Column(name = "content_type")
    private String contentType;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "s3_key", nullable = false)
    private String s3Key;

    @Column(name = "encryption_iv")
    private String encryptionIv;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DocumentCategory category;

    @Column(name = "ocr_text", columnDefinition = "TEXT")
    private String ocrText;

    @Column(name = "ocr_metadata", columnDefinition = "TEXT")
    private String ocrMetadata;

    @Column(name = "tags")
    private String tags;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "expiry_notified")
    @Builder.Default
    private boolean expiryNotified = false;

    @Column(name = "description")
    private String description;

    @Column(name = "is_deleted")
    @Builder.Default
    private boolean deleted = false;
}
