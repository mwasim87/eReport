package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.service.MenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Lightweight endpoint for the frontend nav system.
 * Called by session-manager.js on every page load to build the sidebar.
 *
 *   GET /api/nav/menus?appId=1&userId=MSHEHABI
 *
 * Returns the menus the calling user is allowed to see, resolved via:
 *   tab_ereport_user → tab_ereport_role → tab_ereport_role_menu_map → tab_ereport_menu
 */
@RestController
@RequestMapping("/api/nav")
@RequiredArgsConstructor
@Tag(name = "Navigation", description = "Session-manager nav menu API")
public class SessionNavController {

    private final MenuService menuService;

    @GetMapping("/menus")
    @Operation(summary = "Get active menus for an application (used by session-manager.js)")
    public ResponseEntity<ApiResponse<List<MenuDto>>> getNavMenus(
            @RequestParam Long appId) {
        return ResponseEntity.ok(
            ApiResponse.ok(menuService.getActiveMenus(appId), "Navigation menus retrieved"));
    }
}