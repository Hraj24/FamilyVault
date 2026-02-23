package com.familyvault.audit;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public void log(UUID userId, UUID familyId, AuditAction action,
                    String entityType, UUID entityId, String details) {
        String ipAddress = null;
        String userAgent = null;

        try {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                ipAddress = getClientIp(request);
                userAgent = request.getHeader("User-Agent");
            }
        } catch (Exception e) {
            log.debug("Could not extract request info for audit log");
        }

        AuditLog auditLog = AuditLog.builder()
                .userId(userId)
                .familyId(familyId)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .build();

        auditLogRepository.save(auditLog);
        log.info("Audit: {} by user {} on {} {}", action, userId, entityType, entityId);
    }

    public void log(UUID userId, AuditAction action, String details) {
        log(userId, null, action, null, null, details);
    }

    public Page<AuditLog> getLogsByFamily(UUID familyId, Pageable pageable) {
        return auditLogRepository.findByFamilyIdOrderByTimestampDesc(familyId, pageable);
    }

    public Page<AuditLog> getLogsByUser(UUID userId, Pageable pageable) {
        return auditLogRepository.findByUserIdOrderByTimestampDesc(userId, pageable);
    }

    public Page<AuditLog> getLogsByFamilyAndAction(UUID familyId, AuditAction action, Pageable pageable) {
        return auditLogRepository.findByFamilyIdAndActionOrderByTimestampDesc(familyId, action, pageable);
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
