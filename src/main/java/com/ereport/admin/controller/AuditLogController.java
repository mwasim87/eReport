package com.ereport.admin.controller;

import com.ereport.admin.dto.*;
import com.ereport.admin.service.AuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

/**
 * REST API — Audit log (read-only).
 * Base path: /api/audit
 */
@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@Tag(name = "Audit Log", description = "Read-only audit trail for all admin entities")
public class AuditLogController {

    private final AuditLogService service;

    @GetMapping
    @Operation(summary = "Filter audit log — entityType, appId, performedBy, actionType, from, to, page, size")
    public ResponseEntity<ApiResponse<PageResponse<AuditLogDto>>> filter(
            @RequestParam(required = false) String        entityType,
            @RequestParam(required = false) Long          appId,
            @RequestParam(required = false) String        performedBy,
            @RequestParam(required = false) String        actionType,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "30") int size) {

        return ResponseEntity.ok(ApiResponse.ok(
            service.filter(entityType, appId, performedBy, actionType, from, to, page, size),
            "Audit log retrieved"));
    }
}
