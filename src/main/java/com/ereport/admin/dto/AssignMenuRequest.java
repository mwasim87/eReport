package com.ereport.admin.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.util.List;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class AssignMenuRequest {

    @NotNull(message = "Role ID is required")
    private Long roleId;

    @NotNull(message = "Menu ID list is required")
    private List<Long> menuIds;  // empty list = clear all menus for this role
}