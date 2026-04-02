package com.ereport.admin.repository;

import com.ereport.admin.entity.Application;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    boolean existsByAppCodeIgnoreCase(String appCode);

    Optional<Application> findByAppCodeIgnoreCase(String appCode);

    List<Application> findByAppStatusOrderByAppNameAsc(Application.AppStatus status);

    List<Application> findAllByOrderByAppNameAsc();

    /** is_deleted = 'N' is handled by @SQLRestriction on entity */
    @Query("SELECT COUNT(m) FROM Menu m WHERE m.application.appId = :appId AND m.isDeleted = 'N'")
    Long countMenusByAppId(@Param("appId") Long appId);

    @Query("SELECT COUNT(r) FROM Role r WHERE r.application.appId = :appId AND r.isDeleted = 'N'")
    Long countRolesByAppId(@Param("appId") Long appId);

    @Query("SELECT COUNT(u) FROM User u WHERE u.application.appId = :appId AND u.isDeleted = 'N'")
    Long countUsersByAppId(@Param("appId") Long appId);
}