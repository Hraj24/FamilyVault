package com.familyvault.emergency;

import com.familyvault.audit.AuditAction;
import com.familyvault.audit.AuditService;
import com.familyvault.common.exception.BadRequestException;
import com.familyvault.common.exception.ResourceNotFoundException;
import com.familyvault.family.Family;
import com.familyvault.family.FamilyMember;
import com.familyvault.family.FamilyMemberRepository;
import com.familyvault.family.FamilyRepository;
import com.familyvault.family.FamilyRole;
import com.familyvault.notification.EmailService;
import com.familyvault.user.User;
import com.familyvault.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmergencyService {

    private final EmergencyConfigRepository emergencyConfigRepository;
    private final UserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final EmailService emailService;
    private final AuditService auditService;

    @Value("${app.emergency.inactivity-days:45}")
    private int defaultInactivityDays;

    @Value("${app.emergency.max-checkin-attempts:3}")
    private int defaultMaxCheckinAttempts;

    @Transactional
    public EmergencyConfigDTO configureEmergency(UUID familyId, UUID userId,
            String nomineeName, String nomineeEmail,
            String nomineePhone) {
        // Verify admin access
        FamilyMember member = familyMemberRepository.findByUserIdAndFamilyId(userId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("FamilyMember", "userId", userId));
        if (member.getRole() != FamilyRole.ADMIN) {
            throw new BadRequestException("Only admins can configure emergency settings");
        }

        EmergencyConfig config = emergencyConfigRepository.findByFamilyId(familyId)
                .orElse(EmergencyConfig.builder()
                        .familyId(familyId)
                        .configuredBy(userId)
                        .inactivityThresholdDays(defaultInactivityDays)
                        .maxCheckinAttempts(defaultMaxCheckinAttempts)
                        .build());

        config.setNomineeName(nomineeName);
        config.setNomineeEmail(nomineeEmail);
        config.setNomineePhone(nomineePhone);
        config.setConfiguredBy(userId);

        config = emergencyConfigRepository.save(config);

        auditService.log(userId, familyId, AuditAction.EMERGENCY_CHECKIN,
                "EmergencyConfig", config.getId(), "Emergency settings updated");

        return toDTO(config);
    }

    public EmergencyConfigDTO getConfig(UUID familyId, UUID userId) {
        familyMemberRepository.findByUserIdAndFamilyId(userId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("FamilyMember", "userId", userId));

        EmergencyConfig config = emergencyConfigRepository.findByFamilyId(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("EmergencyConfig", "familyId", familyId));

        return toDTO(config);
    }

    @Transactional
    public void checkin(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        // Reset any emergency configs for families this user admins
        List<FamilyMember> memberships = familyMemberRepository.findByUserId(userId);
        for (FamilyMember m : memberships) {
            if (m.getRole() == FamilyRole.ADMIN) {
                emergencyConfigRepository.findByFamilyId(m.getFamily().getId())
                        .ifPresent(config -> {
                            if (config.getStatus() != EmergencyStatus.ACTIVE) {
                                config.setStatus(EmergencyStatus.ACTIVE);
                                config.setCheckinAttempts(0);
                                emergencyConfigRepository.save(config);
                            }
                        });
            }
        }

        auditService.log(userId, AuditAction.EMERGENCY_CHECKIN, "User checked in manually");
    }

    /**
     * Daily cron job to check for inactive users and trigger emergency flow
     */
    @Scheduled(cron = "0 0 9 * * *")
    @Transactional
    public void checkInactivity() {
        log.info("Running inactivity checker...");

        List<EmergencyConfig> configs = emergencyConfigRepository
                .findByStatusIn(List.of(
                        EmergencyStatus.ACTIVE,
                        EmergencyStatus.INACTIVITY_DETECTED,
                        EmergencyStatus.CHECKIN_PENDING));

        for (EmergencyConfig config : configs) {
            try {
                processInactivityCheck(config);
            } catch (Exception e) {
                log.error("Failed to process inactivity check for family {}: {}",
                        config.getFamilyId(), e.getMessage());
            }
        }
    }

    private void processInactivityCheck(EmergencyConfig config) {
        // Find the admin user for this family
        List<FamilyMember> admins = familyMemberRepository
                .findByFamilyIdAndRole(config.getFamilyId(), FamilyRole.ADMIN);

        if (admins.isEmpty())
            return;

        User admin = admins.get(0).getUser();
        LocalDateTime threshold = LocalDateTime.now().minusDays(config.getInactivityThresholdDays());

        if (admin.getLastLoginAt() == null || admin.getLastLoginAt().isBefore(threshold)) {
            switch (config.getStatus()) {
                case ACTIVE:
                    // First detection - send alert
                    config.setStatus(EmergencyStatus.INACTIVITY_DETECTED);
                    config.setCheckinAttempts(1);
                    config.setLastNotificationSentAt(LocalDateTime.now());
                    emergencyConfigRepository.save(config);

                    emailService.sendInactivityAlert(admin.getEmail(),
                            admin.getFirstName());

                    auditService.log(admin.getId(), config.getFamilyId(),
                            AuditAction.EMERGENCY_NOTIFICATION_SENT,
                            "EmergencyConfig", config.getId(),
                            "Inactivity detected, notification sent");
                    break;

                case INACTIVITY_DETECTED:
                case CHECKIN_PENDING:
                    config.setCheckinAttempts(config.getCheckinAttempts() + 1);
                    config.setLastNotificationSentAt(LocalDateTime.now());

                    if (config.getCheckinAttempts() >= config.getMaxCheckinAttempts()) {
                        // Max attempts reached - notify nominee
                        config.setStatus(EmergencyStatus.NOMINEE_NOTIFIED);
                        config.setNomineeNotifiedAt(LocalDateTime.now());

                        Family family = familyRepository.findById(config.getFamilyId()).orElse(null);
                        String familyName = family != null ? family.getName() : "Unknown";

                        emailService.sendNomineeNotification(
                                config.getNomineeEmail(),
                                config.getNomineeName(),
                                familyName);

                        auditService.log(admin.getId(), config.getFamilyId(),
                                AuditAction.EMERGENCY_NOMINEE_NOTIFIED,
                                "EmergencyConfig", config.getId(),
                                "Nominee notified after " + config.getCheckinAttempts() + " failed check-ins");
                    } else {
                        config.setStatus(EmergencyStatus.CHECKIN_PENDING);
                        emailService.sendInactivityAlert(admin.getEmail(),
                                admin.getFirstName());
                    }

                    emergencyConfigRepository.save(config);
                    break;

                default:
                    break;
            }
        }
    }

    @Transactional
    public void approveAccess(UUID familyId, UUID approverId, boolean isFirstApproval) {
        EmergencyConfig config = emergencyConfigRepository.findByFamilyId(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("EmergencyConfig", "familyId", familyId));

        if (config.getStatus() != EmergencyStatus.NOMINEE_NOTIFIED &&
                config.getStatus() != EmergencyStatus.ACCESS_REQUESTED) {
            throw new BadRequestException("Emergency access cannot be approved in current state");
        }

        if (isFirstApproval) {
            config.setApprovedByFirst(approverId);
            config.setStatus(EmergencyStatus.ACCESS_REQUESTED);
        } else {
            if (config.getApprovedByFirst() == null) {
                throw new BadRequestException("First approval is required before second approval");
            }
            if (config.getApprovedByFirst().equals(approverId)) {
                throw new BadRequestException("Same person cannot provide both approvals");
            }
            config.setApprovedBySecond(approverId);
            config.setStatus(EmergencyStatus.ACCESS_GRANTED);
            config.setAccessUnlockedAt(LocalDateTime.now());
        }

        emergencyConfigRepository.save(config);

        auditService.log(approverId, familyId,
                isFirstApproval ? AuditAction.EMERGENCY_ACCESS_APPROVED : AuditAction.EMERGENCY_ACCESS_GRANTED,
                "EmergencyConfig", config.getId(),
                (isFirstApproval ? "First" : "Second") + " approval granted by " + approverId);
    }

    private EmergencyConfigDTO toDTO(EmergencyConfig config) {
        return EmergencyConfigDTO.builder()
                .id(config.getId())
                .familyId(config.getFamilyId())
                .nomineeName(config.getNomineeName())
                .nomineeEmail(config.getNomineeEmail())
                .nomineePhone(config.getNomineePhone())
                .inactivityThresholdDays(config.getInactivityThresholdDays())
                .checkinAttempts(config.getCheckinAttempts())
                .maxCheckinAttempts(config.getMaxCheckinAttempts())
                .status(config.getStatus())
                .lastNotificationSentAt(config.getLastNotificationSentAt())
                .nomineeNotifiedAt(config.getNomineeNotifiedAt())
                .accessUnlockedAt(config.getAccessUnlockedAt())
                .build();
    }
}
