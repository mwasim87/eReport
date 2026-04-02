package com.ereport.admin.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Common audit trail for all admin entities (APPLICATION, MENU, ROLE, USER, ROLE_MENU).
 * Sequence: SEQ_EREPORT_AUDIT_LOG_ID
 */
@Entity
@Table(name = "TAB_EREPORT_AUDIT_LOG")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_ereport_audit")
    @SequenceGenerator(name = "seq_ereport_audit",
                       sequenceName = "SEQ_EREPORT_AUDIT_LOG_ID",
                       allocationSize = 1)
    @Column(name = "AUDIT_ID")
    private Long auditId;

    @Column(name = "APP_ID")
    private Long appId;

    /** APPLICATION | MENU | ROLE | USER | ROLE_MENU */
    @Column(name = "ENTITY_TYPE", nullable = false, length = 500)
    private String entityType;

    @Column(name = "ENTITY_ID")
    private Long entityId;

    @Column(name = "ENTITY_NAME", length = 500)
    private String entityName;

    /** CREATE | UPDATE | DELETE | ACTIVATE | DEACTIVATE | CLONE | ASSIGN | REVOKE */
    @Column(name = "ACTION_TYPE", nullable = false, length = 50)
    private String actionType;

    @Column(name = "ACTION_DETAIL", length = 4000)
    private String actionDetail;

    @Lob
    @Column(name = "OLD_VALUE")
    private String oldValue;

    @Lob
    @Column(name = "NEW_VALUE")
    private String newValue;

    @Column(name = "PERFORMED_BY", nullable = false, length = 100)
    private String performedBy;

    @Column(name = "PERFORMED_AT")
    private LocalDateTime performedAt;

    @Column(name = "IP_ADDRESS", length = 50)
    private String ipAddress;

    @Column(name = "SESSION_ID", length = 200)
    private String sessionId;

    @PrePersist
    void onCreate() {
        if (performedAt == null) performedAt = LocalDateTime.now();
    }
}
