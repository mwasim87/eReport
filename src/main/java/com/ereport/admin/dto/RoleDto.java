package com.ereport.admin.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

/**
 * RoleDto — DDL aligned (v1.1).
 * Permission columns are VARCHAR2(1) 'Y'/'N' in the DB.
 * We expose them as Boolean here for frontend convenience
 * and convert in the mapper/service.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleDto {

    private Long roleId;

    @NotNull(message = "Application ID is required")
    private Long appId;

    private String appName;

    @NotBlank(message = "Role name is required")
    @Size(max = 200)
    private String roleName;

    @Size(max = 100)
    private String roleIcon;

    @Size(max = 30)
    private String roleColor;

    @Size(max = 500)
    private String roleDesc;

    /** Exposed as Boolean (true=Y, false=N) for frontend. Converted in mapper. */
    private Boolean permDownload;
    private Boolean permPrint;
    private Boolean permExport;
    private Boolean permIsAdmin;

    /** 'Y'/'N' */
    private String isActive;

    private LocalDateTime createdAt;

    /** Menu IDs assigned to this role (used in assign-menus request). */
    private List<Long> menuIds;

    /** Derived count — populated by service. */
    private Long userCount;
}
