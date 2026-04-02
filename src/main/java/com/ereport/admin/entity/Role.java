package com.ereport.admin.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.SQLRestriction;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Role scoped per Application.  RBAC model.
 *
 * DDL alignment (v1.1):
 *   - perm_download, perm_print, perm_export, perm_is_admin
 *     → VARCHAR2(1) 'Y'/'N'  (was INTEGER 0/1)
 *   - is_active, is_deleted → VARCHAR2(1) 'Y'/'N'
 *   - role_name  VARCHAR2(200)
 *   - role_color VARCHAR2(30)
 *   - sequence   SEQ_EREPORT_ROLE_ID
 */
@Entity
@Table(name = "TAB_EREPORT_ROLE")
@SQLRestriction("IS_DELETED = 'N'")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_ereport_role")
    @SequenceGenerator(name = "seq_ereport_role",
                       sequenceName = "SEQ_EREPORT_ROLE_ID",
                       allocationSize = 1)
    @Column(name = "ROLE_ID")
    @EqualsAndHashCode.Include
    private Long roleId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "APP_ID", nullable = false)
    @ToString.Exclude
    private Application application;

    @Column(name = "ROLE_NAME", nullable = false, length = 200)
    private String roleName;

    @Column(name = "ROLE_ICON", length = 100)
    @Builder.Default
    private String roleIcon = "fa-user";

    @Column(name = "ROLE_COLOR", length = 30)
    @Builder.Default
    private String roleColor = "#0ea5e9";

    @Column(name = "ROLE_DESC", length = 500)
    private String roleDesc;

    /** VARCHAR2(1): 'Y' = allowed, 'N' = not allowed */
    @Column(name = "PERM_DOWNLOAD", length = 1)
    @Builder.Default
    private String permDownload = "N";

    @Column(name = "PERM_PRINT", length = 1)
    @Builder.Default
    private String permPrint = "Y";

    @Column(name = "PERM_EXPORT", length = 1)
    @Builder.Default
    private String permExport = "N";

    @Column(name = "PERM_IS_ADMIN", length = 1)
    @Builder.Default
    private String permIsAdmin = "N";

    @Column(name = "IS_ACTIVE", length = 1, nullable = false)
    @Builder.Default
    private String isActive = "Y";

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

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "TAB_EREPORT_ROLE_MENU_MAP",
        joinColumns        = @JoinColumn(name = "ROLE_ID"),
        inverseJoinColumns = @JoinColumn(name = "MENU_ID")
    )
    @ToString.Exclude
    private List<Menu> menus;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        if (isActive  == null) isActive  = "Y";
        if (isDeleted == null) isDeleted = "N";
    }

    @PreUpdate
    void onUpdate() { updatedAt = LocalDateTime.now(); }

    /* ── Convenience helpers used by service / DTO layer ── */
    public boolean isPermDownload() { return "Y".equalsIgnoreCase(permDownload); }
    public boolean isPermPrint()    { return "Y".equalsIgnoreCase(permPrint);    }
    public boolean isPermExport()   { return "Y".equalsIgnoreCase(permExport);   }
    public boolean isPermIsAdmin()  { return "Y".equalsIgnoreCase(permIsAdmin);  }
}
