package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.service.MenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API — Menu management.
 * Every menu MUST be linked to an Application.
 *
 * Base path: /api/menus
 */
@RestController
@RequestMapping("/api/menus")
@RequiredArgsConstructor
@Tag(name = "Menus", description = "Menu management — must belong to an Application")
public class MenuController {

    private final MenuService service;
    private static final String HDR_USER = "X-User-Id";
    private static final String DEFAULT   = "SYSTEM";

    private String caller(HttpServletRequest req) {
        String v = req.getHeader(HDR_USER);
        return (v != null && !v.isBlank()) ? v : DEFAULT;
    }

    // ── GET tree (hierarchical) ───────────────────────────────────────────────
    @GetMapping("/tree")
    @Operation(summary = "Get full hierarchical menu tree for an application")
    public ResponseEntity<ApiResponse<List<MenuDto>>> getTree(
            @RequestParam Long appId) {
        return ResponseEntity.ok(ApiResponse.ok(service.getMenuTree(appId), "Menu tree retrieved"));
    }

    // ── GET active menus (flat — for session nav) ─────────────────────────────
    @GetMapping("/active")
    @Operation(summary = "Get flat list of active menus for an application (used by session-manager)")
    public ResponseEntity<ApiResponse<List<MenuDto>>> getActive(
            @RequestParam Long appId) {
        return ResponseEntity.ok(ApiResponse.ok(service.getActiveMenus(appId), "Active menus retrieved"));
    }

    // ── CREATE ────────────────────────────────────────────────────────────────
    @PostMapping
    @Operation(summary = "Create menu item — appId required (Application is ROOT)")
    public ResponseEntity<ApiResponse<MenuDto>> create(
            @Valid @RequestBody MenuDto dto,
            HttpServletRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.created(service.create(dto, caller(req)), "Menu created"));
    }

    // ── UPDATE ────────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    @Operation(summary = "Update menu item")
    public ResponseEntity<ApiResponse<MenuDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody MenuDto dto,
            HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(service.update(id, dto, caller(req)), "Menu updated"));
    }

    // ── TOGGLE ACTIVE ─────────────────────────────────────────────────────────
    @PatchMapping("/{id}/toggle-active")
    @Operation(summary = "Toggle menu is_active flag between 'Y' and 'N'")
    public ResponseEntity<ApiResponse<MenuDto>> toggleActive(
            @PathVariable Long id,
            HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(service.toggleActive(id, caller(req)), "Menu status toggled"));
    }

    // ── DELETE ────────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @Operation(summary = "Soft-delete menu; children promoted to top level")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long id,
            HttpServletRequest req) {
        service.delete(id, caller(req));
        return ResponseEntity.ok(ApiResponse.noContent("Menu deleted"));
    }
}
