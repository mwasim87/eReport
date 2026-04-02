package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.entity.User.UserStatus;
import com.ereport.admin.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

/**
 * REST API — User management.
 * Users must be assigned to a Role which belongs to an Application.
 *
 * Base path: /api/users
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User management — RBAC via Roles")
public class UserController {

    private final UserService service;
    private static final String HDR_USER = "X-User-Id";
    private static final String DEFAULT   = "SYSTEM";

    private String caller(HttpServletRequest req) {
        String v = req.getHeader(HDR_USER);
        return (v != null && !v.isBlank()) ? v : DEFAULT;
    }

    // ── SEARCH (paginated) ────────────────────────────────────────────────────
    @GetMapping
    @Operation(summary = "Search users with filters — appId, roleId, status, search text, page, size")
    public ResponseEntity<ApiResponse<PageResponse<UserDto>>> search(
            @RequestParam(required = false) Long    appId,
            @RequestParam(required = false) Long    roleId,
            @RequestParam(required = false) String  status,
            @RequestParam(required = false) String  search,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {

        UserStatus statusEnum = null;
        if (status != null && !status.isBlank()) {
            try { statusEnum = UserStatus.valueOf(status.toUpperCase()); }
            catch (IllegalArgumentException ignored) {}
        }
        return ResponseEntity.ok(ApiResponse.ok(
            service.search(appId, roleId, statusEnum, search, page, size),
            "Users retrieved"));
    }

    // ── GET one ───────────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID")
    public ResponseEntity<ApiResponse<UserDto>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(service.findById(id), "User found"));
    }

    // ── CREATE ────────────────────────────────────────────────────────────────
    @PostMapping
    @Operation(summary = "Create user — appId and roleId required")
    public ResponseEntity<ApiResponse<UserDto>> create(
            @Valid @RequestBody UserDto dto,
            HttpServletRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.created(service.create(dto, caller(req)), "User created"));
    }

    // ── UPDATE ────────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    @Operation(summary = "Update user details")
    public ResponseEntity<ApiResponse<UserDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody UserDto dto,
            HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(service.update(id, dto, caller(req)), "User updated"));
    }

    // ── TOGGLE STATUS ─────────────────────────────────────────────────────────
    @PatchMapping("/{id}/status")
    @Operation(summary = "Change user status — ACTIVE | BLOCKED | PENDING")
    public ResponseEntity<ApiResponse<UserDto>> setStatus(
            @PathVariable Long id,
            @RequestParam String status,
            HttpServletRequest req) {
        UserStatus s = UserStatus.valueOf(status.toUpperCase());
        return ResponseEntity.ok(ApiResponse.ok(service.toggleStatus(id, s, caller(req)), "Status updated"));
    }

    // ── RESET PASSWORD ────────────────────────────────────────────────────────
    @PostMapping("/{id}/reset-password")
    @Operation(summary = "Reset user temporary password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody ResetPasswordRequest body,
            HttpServletRequest req) {
        service.resetPassword(id, body.getNewPassword(),
            Boolean.TRUE.equals(body.getForceChange()), caller(req));
        return ResponseEntity.ok(ApiResponse.noContent("Password reset"));
    }

    // ── ASSIGN ROLE ───────────────────────────────────────────────────────────
    @PostMapping("/assign-role")
    @Operation(summary = "Assign a new role to a user")
    public ResponseEntity<ApiResponse<UserDto>> assignRole(
            @Valid @RequestBody AssignRoleRequest body,
            HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(
            service.assignRole(body, caller(req)), "Role assigned"));
    }

    // ── DELETE ────────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @Operation(summary = "Soft-delete user (sets is_deleted = 'Y')")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long id,
            HttpServletRequest req) {
        service.delete(id, caller(req));
        return ResponseEntity.ok(ApiResponse.noContent("User deleted"));
    }
}