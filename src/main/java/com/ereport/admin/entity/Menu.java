package com.ereport.admin.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.SQLRestriction;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Navigation menu item.  Every menu MUST belong to an Application.
 *
 * DDL alignment (v1.1):
 *   - is_active   → VARCHAR2(1) 'Y'/'N'  (was INTEGER 1/0)
 *   - is_deleted  → VARCHAR2(1) 'N'/'Y'
 *   - page_id     VARCHAR2(500)
 *   - menu_label  VARCHAR2(300)
 *   - menu_link   VARCHAR2(2000)
 *   - badge_text  VARCHAR2(100)
 *   - sequence    SEQ_EREPORT_MENU_ID
 */
@Entity
@Table(name = "TAB_EREPORT_MENU")
@SQLRestriction("IS_DELETED = 'N'")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Menu {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_ereport_menu")
    @SequenceGenerator(name = "seq_ereport_menu",
                       sequenceName = "SEQ_EREPORT_MENU_ID",
                       allocationSize = 1)
    @Column(name = "MENU_ID")
    @EqualsAndHashCode.Include
    private Long menuId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "APP_ID", nullable = false)
    @ToString.Exclude
    private Application application;

    @Column(name = "PAGE_ID", nullable = false, length = 500)
    private String pageId;

    @Column(name = "MENU_LABEL", nullable = false, length = 300)
    private String menuLabel;

    @Column(name = "MENU_ICON", length = 100)
    @Builder.Default
    private String menuIcon = "fa-circle";

    @Column(name = "MENU_LINK", length = 2000)
    private String menuLink;

    @Column(name = "MENU_SECTION", length = 100)
    @Builder.Default
    private String menuSection = "Dashboards";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "PARENT_ID")
    @ToString.Exclude
    private Menu parent;

    @OneToMany(mappedBy = "parent", fetch = FetchType.LAZY)
    @ToString.Exclude
    private List<Menu> children;

    @Column(name = "DISPLAY_ORDER")
    @Builder.Default
    private Integer displayOrder = 10;

    @Column(name = "BADGE_TEXT", length = 100)
    private String badgeText;

    /** DDL: VARCHAR2(1) 'Y'/'N'. Active = 'Y'. */
    @Column(name = "IS_ACTIVE", length = 1, nullable = false)
    @Builder.Default
    private String isActive = "Y";

    /** DDL: VARCHAR2(1) 'N'/'Y'. */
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
        if (isActive  == null) isActive  = "Y";
        if (isDeleted == null) isDeleted = "N";
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
