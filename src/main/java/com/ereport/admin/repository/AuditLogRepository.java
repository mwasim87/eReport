package com.ereport.admin.repository;

import com.ereport.admin.entity.AuditLog;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("""
        SELECT a FROM AuditLog a
        WHERE (:entityType  IS NULL OR a.entityType  = :entityType)
          AND (:appId        IS NULL OR a.appId       = :appId)
          AND (:performedBy  IS NULL OR a.performedBy = :performedBy)
          AND (:actionType   IS NULL OR a.actionType  = :actionType)
          AND (:from         IS NULL OR a.performedAt >= :from)
          AND (:to           IS NULL OR a.performedAt <= :to)
        ORDER BY a.performedAt DESC
        """)
    Page<AuditLog> filter(
        @Param("entityType")  String        entityType,
        @Param("appId")       Long          appId,
        @Param("performedBy") String        performedBy,
        @Param("actionType")  String        actionType,
        @Param("from")        LocalDateTime from,
        @Param("to")          LocalDateTime to,
        Pageable              pageable
    );
}