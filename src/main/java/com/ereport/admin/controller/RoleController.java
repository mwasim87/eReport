package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.service.RoleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API — Role management.
 * Roles are scoped per Application.
 *
 * Base path: /api/roles
 */
@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
@Tag(name = "Roles", description = "Role management — scoped per Application (RBAC)")
public class RoleController {

    private final RoleService service;
    private static final String HDR_USER = "X-User-Id";
    private static final String DEFAULT   = "SYSTEM";

    private String caller(HttpServletRequest req) {
        String v = req.getHeader(HDR_USER);
        return (v != null && !v.isBlank()) ? v : DEFAULT;
    }

    // ── GET all ───────────────────────────────────────────────────────────────
    @GetMapping
    @Operation(summary = "List roles — optionally filtered by appId")
    public ResponseEntity<ApiResponse<List<RoleDto>>> findAll(
            @RequestParam(required = false) Long appId) {
        List<RoleDto> data = (appId != null) ? service.findByApp(appId) : service.findAll();
        return ResponseEntity.ok(ApiResponse.ok(data, "Roles retrieved"));
    }

    // ── GET one ───────────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    @Operation(summary = "Get role by ID")
    public ResponseEntity<ApiResponse<RoleDto>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(service.findById(id), "Role found"));
    }

    // ── CREATE ────────────────────────────────────────────────────────────────
    @PostMapping
    @Operation(summary = "Create role for an application")
    public ResponseEntity<ApiResponse<RoleDto>> create(
            @Valid @RequestBody RoleDto dto,
            HttpServletRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.created(service.create(dto, caller(req)), "Role created"));
    }

    // ── UPDATE ────────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    @Operation(summary = "Update role details and permissions")
    public ResponseEntity<ApiResponse<RoleDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody RoleDto dto,
            HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(service.update(id, dto, caller(req)), "Role updated"));
    }

    // ── ASSIGN MENUS ──────────────────────────────────────────────────────────
    @PostMapping("/assign-menus")
    @Operation(summary = "Assign menus to role (replaces existing assignment)")
    public ResponseEntity<ApiResponse<RoleDto>> assignMenus(
            @Valid @RequestBody AssignMenuRequest req,
            HttpServletRequest httpReq) {
        return ResponseEntity.ok(ApiResponse.ok(
            service.assignMenus(req, caller(httpReq)), "Menus assigned to role"));
    }

    // ── DELETE ────────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @Operation(summary = "Soft-delete role (fails if users are assigned)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long id,
            HttpServletRequest req) {
        service.delete(id, caller(req));
        return ResponseEntity.ok(ApiResponse.noContent("Role deleted"));
    }
}
