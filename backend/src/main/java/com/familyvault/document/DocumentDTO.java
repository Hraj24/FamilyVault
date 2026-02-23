package com.familyvault.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentDTO {
    private UUID id;
    private UUID familyId;
    private UUID uploadedBy;
    private String fileName;
    private String originalFileName;
    private String contentType;
    private Long fileSize;
    private DocumentCategory category;
    private String ocrText;
    private String ocrMetadata;
    private String tags;
    private LocalDate expiryDate;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
