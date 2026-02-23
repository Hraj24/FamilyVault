package com.familyvault.document;

import com.familyvault.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/doc")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping("/upload")
    public ResponseEntity<DocumentDTO> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("familyId") UUID familyId,
            @RequestParam("category") DocumentCategory category,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "expiryDate", required = false) LocalDate expiryDate,
            @AuthenticationPrincipal User user) {
        DocumentDTO doc = documentService.uploadDocument(
                familyId, user.getId(), file, category, description, expiryDate);
        return ResponseEntity.ok(doc);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DocumentDTO> getDocument(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {
        DocumentDTO doc = documentService.getDocument(id, user.getId());
        return ResponseEntity.ok(doc);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {
        DocumentDTO docMeta = documentService.getDocument(id, user.getId());
        byte[] data = documentService.downloadDocument(id, user.getId());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + docMeta.getOriginalFileName() + "\"")
                .contentType(MediaType.parseMediaType(
                        docMeta.getContentType() != null ? docMeta.getContentType() : "application/octet-stream"))
                .body(data);
    }

    @GetMapping("/family/{familyId}")
    public ResponseEntity<Page<DocumentDTO>> getDocumentsByFamily(
            @PathVariable UUID familyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user) {
        Page<DocumentDTO> docs = documentService.getDocumentsByFamily(
                familyId, user.getId(),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ResponseEntity.ok(docs);
    }

    @GetMapping("/category/{type}")
    public ResponseEntity<Page<DocumentDTO>> getDocumentsByCategory(
            @PathVariable DocumentCategory type,
            @RequestParam UUID familyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user) {
        Page<DocumentDTO> docs = documentService.getDocumentsByCategory(
                familyId, type, user.getId(),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ResponseEntity.ok(docs);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDocument(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {
        documentService.deleteDocument(id, user.getId());
        return ResponseEntity.noContent().build();
    }
}
