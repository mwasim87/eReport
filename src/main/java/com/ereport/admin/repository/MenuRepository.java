package com.ereport.admin.repository;

import com.ereport.admin.entity.Menu;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MenuRepository extends JpaRepository<Menu, Long> {

    /** Root menus (no parent) for a given app — tree top level */
    List<Menu> findByApplication_AppIdAndParentIsNullOrderByMenuSectionAscDisplayOrderAsc(Long appId);

    /** All menus for an app (for building full tree) */
    List<Menu> findByApplication_AppIdOrderByMenuSectionAscDisplayOrderAsc(Long appId);

    /** Duplicate page_id check (create) */
    boolean existsByApplication_AppIdAndPageId(Long appId, String pageId);

    /** Duplicate page_id check (update — exclude self) */
    boolean existsByApplication_AppIdAndPageIdAndMenuIdNot(Long appId, String pageId, Long excludeMenuId);

    /** Active menus only — used by session-manager API to build navigation */
    @Query("""
        SELECT m FROM Menu m
        WHERE m.application.appId = :appId
          AND m.isActive  = 'Y'
          AND m.isDeleted = 'N'
        ORDER BY m.menuSection, m.displayOrder
        """)
    List<Menu> findActiveMenusByAppId(@Param("appId") Long appId);

    /** Used by delete to find children that need to be re-parented */
    @Query("SELECT m FROM Menu m WHERE m.parent.menuId = :parentId AND m.isDeleted = 'N'")
    List<Menu> findChildrenByParentId(@Param("parentId") Long parentId);
}