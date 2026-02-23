package com.familyvault.emergency;

import com.familyvault.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "emergency_configs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmergencyConfig extends BaseEntity {

    @Column(name = "family_id", nullable = false, unique = true)
    private UUID familyId;

    @Column(name = "configured_by", nullable = false)
    private UUID configuredBy;

    @Column(name = "nominee_name")
    private String nomineeName;

    @Column(name = "nominee_email", nullable = false)
    private String nomineeEmail;

    @Column(name = "nominee_phone")
    private String nomineePhone;

    @Column(name = "inactivity_threshold_days")
    @Builder.Default
    private int inactivityThresholdDays = 45;

    @Column(name = "checkin_attempts")
    @Builder.Default
    private int checkinAttempts = 0;

    @Column(name = "max_checkin_attempts")
    @Builder.Default
    private int maxCheckinAttempts = 3;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private EmergencyStatus status = EmergencyStatus.ACTIVE;

    @Column(name = "last_notification_sent_at")
    private LocalDateTime lastNotificationSentAt;

    @Column(name = "nominee_notified_at")
    private LocalDateTime nomineeNotifiedAt;

    @Column(name = "access_unlocked_at")
    private LocalDateTime accessUnlockedAt;

    @Column(name = "approved_by_first")
    private UUID approvedByFirst;

    @Column(name = "approved_by_second")
    private UUID approvedBySecond;
}
