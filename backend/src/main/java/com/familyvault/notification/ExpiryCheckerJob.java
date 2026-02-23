package com.familyvault.notification;

import com.familyvault.document.Document;
import com.familyvault.document.DocumentRepository;
import com.familyvault.user.User;
import com.familyvault.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class ExpiryCheckerJob {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    /**
     * Runs daily at 8:00 AM to check for documents expiring within 30 days
     */
    @Scheduled(cron = "0 0 8 * * *")
    public void checkExpiringDocuments() {
        log.info("Running expiry checker job...");

        LocalDate now = LocalDate.now();
        LocalDate thirtyDaysFromNow = now.plusDays(30);

        List<Document> expiringDocs = documentRepository
                .findByExpiryDateBetweenAndExpiryNotifiedFalseAndDeletedFalse(now, thirtyDaysFromNow);

        log.info("Found {} documents expiring within 30 days", expiringDocs.size());

        for (Document doc : expiringDocs) {
            try {
                User uploader = userRepository.findById(doc.getUploadedBy()).orElse(null);
                if (uploader != null) {
                    emailService.sendExpiryReminder(
                            uploader.getEmail(),
                            doc.getOriginalFileName(),
                            doc.getExpiryDate().toString());
                    doc.setExpiryNotified(true);
                    documentRepository.save(doc);
                    log.info("Expiry notification sent for document: {}", doc.getOriginalFileName());
                }
            } catch (Exception e) {
                log.error("Failed to process expiry for document {}: {}", doc.getId(), e.getMessage());
            }
        }
    }
}
