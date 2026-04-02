package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.service.ApplicationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API — Application management.
 * Application is the ROOT entity; all menus, roles and users belong to it.
 *
 * Base path: /api/applications
 */
@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
@Tag(name = "Applications", description = "Application management — ROOT entity")
public class ApplicationController {

    private final ApplicationService service;

    // Header key used to identify the calling user; replace with JWT extraction in production.
    private static final String HDR_USER = "X-User-Id";
    private static final String DEFAULT   = "SYSTEM";

    private String caller(HttpServletRequest req) {
        String v = req.getHeader(HDR_USER);
        return (v != null && !v.isBlank()) ? v : DEFAULT;
    }

    // ── GET all ──────────────────────────────────────────────────────────────
    @GetMapping
    @Operation(summary = "List all non-deleted applications")
    public ResponseEntity<ApiResponse<List<ApplicationDto>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok(service.findAll(), "Applications retrieved"));
    }

    // ── GET one ───────────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    @Operation(summary = "Get application by ID")
    public ResponseEntity<ApiResponse<ApplicationDto>> findById(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(service.findById(id), "Application found"));
    }

    // ── CREATE ────────────────────────────────────────────────────────────────
    @PostMapping
    @Operation(summary = "Create application (ROOT entity — create first)")
    public ResponseEntity<ApiResponse<ApplicationDto>> create(
            @Valid @RequestBody ApplicationDto dto,
            jakarta.servlet.http.HttpServletRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.created(service.create(dto, caller(req)), "Application created"));
    }

    // ── UPDATE ────────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    @Operation(summary = "Update application")
    public ResponseEntity<ApiResponse<ApplicationDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody ApplicationDto dto,
            jakarta.servlet.http.HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(service.update(id, dto, caller(req)), "Application updated"));
    }

    // ── DELETE ────────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @Operation(summary = "Soft-delete application (sets is_deleted = 'Y')")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long id,
            jakarta.servlet.http.HttpServletRequest req) {
        service.delete(id, caller(req));
        return ResponseEntity.ok(ApiResponse.noContent("Application deleted"));
    }
}
