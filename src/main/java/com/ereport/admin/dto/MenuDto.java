package com.ereport.admin.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

/**
 * MenuDto — DDL aligned (v1.1).
 * - pageId VARCHAR2(500)
 * - menuLabel VARCHAR2(300)
 * - menuLink VARCHAR2(2000)
 * - isActive String 'Y'/'N'
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MenuDto {

    private Long menuId;

    @NotNull(message = "Application ID is required")
    private Long appId;

    private String appName;
    private String appCode;

    @NotBlank(message = "Page ID is required")
    @Size(max = 500)
    private String pageId;

    @NotBlank(message = "Menu label is required")
    @Size(max = 300)
    private String menuLabel;

    @Size(max = 100)
    private String menuIcon;

    @Size(max = 2000)
    private String menuLink;

    @Size(max = 100)
    private String menuSection;

    private Long    parentId;
    private String  parentLabel;
    private Integer displayOrder;

    @Size(max = 100)
    private String badgeText;

    /** 'Y' = active, 'N' = inactive — matches DDL VARCHAR2(1) */
    private String isActive;

    private LocalDateTime createdAt;
    private Integer       treeLevel;
    private String        fullPath;

    /** Populated for tree endpoint */
    private List<MenuDto> children;
}
