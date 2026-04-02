package com.ereport.admin.dto;

import com.ereport.admin.entity.Application.AppStatus;
import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * ApplicationDto — sizes aligned to DDL v1.1.
 * app_code VARCHAR2(50), app_name VARCHAR2(300), app_purpose VARCHAR2(2000)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApplicationDto {

    private Long appId;

    @NotBlank(message = "App code is required")
    @Size(max = 50, message = "App code max 50 chars")
    @Pattern(regexp = "^APP-[A-Z0-9_-]+$", message = "Code must match APP-XXXXX format")
    private String appCode;

    @NotBlank(message = "App name is required")
    @Size(max = 300, message = "App name max 300 chars")
    private String appName;

    @Size(max = 2000, message = "Purpose max 2000 chars")
    private String appPurpose;

    @Size(max = 30)
    private String appVersion;

    @Size(max = 2000)
    private String appUrl;

    @Size(max = 100)
    private String appIcon;

    @Size(max = 20)
    private String appColor;

    private AppStatus appStatus;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String        createdBy;

    /** Derived counts — populated by service layer. */
    private Long menuCount;
    private Long roleCount;
    private Long userCount;
}
