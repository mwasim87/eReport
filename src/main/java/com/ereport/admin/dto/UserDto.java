package com.ereport.admin.dto;

import com.ereport.admin.entity.User.UserStatus;
import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

/**
 * UserDto — DDL aligned (v1.1).
 * - username  VARCHAR2(200)
 * - firstName VARCHAR2(500)
 * - lastName  VARCHAR2(500)
 * - email     VARCHAR2(200)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {

    private Long userId;

    @NotNull(message = "Application ID is required")
    private Long appId;

    private String appName;
    private String appColor;

    @NotNull(message = "Role ID is required")
    private Long roleId;

    private String roleName;
    private String roleIcon;
    private String roleColor;

    @NotBlank(message = "Username is required")
    @Size(max = 200, message = "Username max 200 chars")  // FIX-3 aligned
    private String username;

    @NotBlank(message = "First name is required")
    @Size(max = 500)
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(max = 500)
    private String lastName;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Size(max = 200)
    private String email;

    @Size(max = 30)
    private String mobile;

    @Size(max = 100)
    private String department;

    @Size(max = 100)
    private String branch;

    /** Only set on create — never returned in responses. */
    private String tempPassword;

    /** true = force change on next login */
    private Boolean forcePwChange;

    /** true = use role's default menu list */
    private Boolean useRoleMenu;

    private UserStatus userStatus;

    private LocalDateTime lastLoginAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /** Resolved from role (populated by service) */
    private Boolean permDownload;
    private Boolean permPrint;
    private Boolean permExport;
    private Boolean permIsAdmin;

    /** Only used when useRoleMenu = false */
    private List<Long> menuIds;
}
