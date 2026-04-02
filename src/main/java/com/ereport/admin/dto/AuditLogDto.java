package com.ereport.admin.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class AuditLogDto {
    private Long          auditId;
    private Long          appId;
    private String        appName;     // resolved from appId
    private String        entityType;
    private Long          entityId;
    private String        entityName;
    private String        actionType;
    private String        actionDetail;
    private String        oldValue;
    private String        newValue;
    private String        performedBy;
    private LocalDateTime performedAt;
    private String        ipAddress;
    private String        sessionId;
}
