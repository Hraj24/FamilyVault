package com.familyvault.emergency;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmergencyConfigDTO {
    private UUID id;
    private UUID familyId;
    private String nomineeName;
    private String nomineeEmail;
    private String nomineePhone;
    private int inactivityThresholdDays;
    private int checkinAttempts;
    private int maxCheckinAttempts;
    private EmergencyStatus status;
    private LocalDateTime lastNotificationSentAt;
    private LocalDateTime nomineeNotifiedAt;
    private LocalDateTime accessUnlockedAt;
}
