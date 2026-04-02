package com.ereport.admin.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * RBAC mapping: which menus a role can access.
 * Sequence: SEQ_EREPORT_ROLE_MENU_ID
 */
@Entity
@Table(name = "TAB_EREPORT_ROLE_MENU_MAP")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleMenuMap {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_ereport_role_menu")
    @SequenceGenerator(name = "seq_ereport_role_menu",
                       sequenceName = "SEQ_EREPORT_ROLE_MENU_ID",
                       allocationSize = 1)
    @Column(name = "MAP_ID")
    private Long mapId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ROLE_ID", nullable = false)
    @ToString.Exclude
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MENU_ID", nullable = false)
    @ToString.Exclude
    private Menu menu;

    @Column(name = "CREATED_BY", nullable = false, length = 100)
    private String createdBy;

    @Column(name = "CREATED_AT", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() { createdAt = LocalDateTime.now(); }
}
