package com.ereport.admin.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.SQLRestriction;
import java.time.LocalDateTime;

/**
 * System user.  Must be assigned to a Role which belongs to an Application.
 *
 * DDL alignment (v1.1):
 *   - username       VARCHAR2(200)  (FIX-3 — was VARCHAR2(1000))
 *   - first_name     VARCHAR2(500)
 *   - last_name      VARCHAR2(500)
 *   - temp_password  VARCHAR2(4000)
 *   - force_pw_change, use_role_menu → VARCHAR2(1) 'Y'/'N'
 *   - is_deleted     → VARCHAR2(1)  'N'/'Y'
 *   - sequence       SEQ_EREPORT_USER_ID
 */
@Entity
@Table(name = "TAB_EREPORT_USER")
@SQLRestriction("IS_DELETED = 'N'")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_ereport_user")
    @SequenceGenerator(name = "seq_ereport_user",
                       sequenceName = "SEQ_EREPORT_USER_ID",
                       allocationSize = 1)
    @Column(name = "USER_ID")
    @EqualsAndHashCode.Include
    private Long userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "APP_ID", nullable = false)
    @ToString.Exclude
    private Application application;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ROLE_ID", nullable = false)
    @ToString.Exclude
    private Role role;

    /** FIX-3: VARCHAR2(200) — not VARCHAR2(1000). */
    @Column(name = "USERNAME", nullable = false, unique = true, length = 200)
    private String username;

    @Column(name = "FIRST_NAME", nullable = false, length = 500)
    private String firstName;

    @Column(name = "LAST_NAME", nullable = false, length = 500)
    private String lastName;

    @Column(name = "EMAIL", nullable = false, unique = true, length = 200)
    private String email;

    @Column(name = "MOBILE", length = 30)
    private String mobile;

    @Column(name = "DEPARTMENT", length = 100)
    private String department;

    @Column(name = "BRANCH", length = 100)
    private String branch;

    @Column(name = "TEMP_PASSWORD", length = 4000)
    private String tempPassword;

    /** VARCHAR2(1): 'Y' = must change, 'N' = no change required. */
    @Column(name = "FORCE_PW_CHANGE", length = 1)
    @Builder.Default
    private String forcePwChange = "Y";

    /** VARCHAR2(1): 'Y' = inherit role menus, 'N' = use custom menu list. */
    @Column(name = "USE_ROLE_MENU", length = 1)
    @Builder.Default
    private String useRoleMenu = "Y";

    @Enumerated(EnumType.STRING)
    @Column(name = "USER_STATUS", length = 20)
    @Builder.Default
    private UserStatus userStatus = UserStatus.ACTIVE;

    @Column(name = "LAST_LOGIN_AT")
    private LocalDateTime lastLoginAt;

    @Column(name = "IS_DELETED", length = 1, nullable = false)
    @Builder.Default
    private String isDeleted = "N";

    @Column(name = "CREATED_BY", nullable = false, length = 100)
    private String createdBy;

    @Column(name = "CREATED_AT", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "UPDATED_BY", length = 100)
    private String updatedBy;

    @Column(name = "UPDATED_AT")
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        if (isDeleted     == null) isDeleted     = "N";
        if (forcePwChange == null) forcePwChange = "Y";
        if (useRoleMenu   == null) useRoleMenu   = "Y";
    }

    @PreUpdate
    void onUpdate() { updatedAt = LocalDateTime.now(); }

    /* ── Convenience helpers ── */
    public boolean isForcePwChange() { return "Y".equalsIgnoreCase(forcePwChange); }
    public boolean isUseRoleMenu()   { return "Y".equalsIgnoreCase(useRoleMenu);   }

    public enum UserStatus { ACTIVE, BLOCKED, PENDING }
}
