package com.familyvault.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@familyvault.com}")
    private String fromEmail;

    public void sendEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("Email sent to: {} subject: {}", to, subject);
        } catch (Exception e) {
            // In MVP, log and continue - don't break the flow
            log.warn("Failed to send email to {}: {}. Continuing without email.", to, e.getMessage());
        }
    }

    public void sendExpiryReminder(String to, String documentName, String expiryDate) {
        String subject = "FamilyVault - Document Expiry Reminder";
        String body = String.format(
                "Dear User,\n\n" +
                        "Your document '%s' is expiring on %s.\n" +
                        "Please review and renew if needed.\n\n" +
                        "Best regards,\nFamilyVault Team",
                documentName, expiryDate);
        sendEmail(to, subject, body);
    }

    public void sendInactivityAlert(String to, String userName) {
        String subject = "FamilyVault - Activity Confirmation Required";
        String body = String.format(
                "Dear %s,\n\n" +
                        "We noticed you haven't logged into FamilyVault recently.\n" +
                        "Please log in or use the check-in feature to confirm your activity.\n\n" +
                        "If you don't respond, your emergency nominee may be notified.\n\n" +
                        "Best regards,\nFamilyVault Team",
                userName);
        sendEmail(to, subject, body);
    }

    public void sendNomineeNotification(String to, String nomineeName, String familyName) {
        String subject = "FamilyVault - Emergency Access Notification";
        String body = String.format(
                "Dear %s,\n\n" +
                        "You have been designated as an emergency nominee for the '%s' family vault.\n" +
                        "The family administrator has been inactive, and you may be granted read-only access.\n\n" +
                        "An admin will review and approve your access request.\n\n" +
                        "Best regards,\nFamilyVault Team",
                nomineeName, familyName);
        sendEmail(to, subject, body);
    }
}
