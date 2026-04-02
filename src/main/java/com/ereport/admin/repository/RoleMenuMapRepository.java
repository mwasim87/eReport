package com.ereport.admin.repository;

import com.ereport.admin.entity.RoleMenuMap;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RoleMenuMapRepository extends JpaRepository<RoleMenuMap, Long> {

    List<RoleMenuMap> findByRole_RoleId(Long roleId);

    void deleteByRole_RoleId(Long roleId);

    boolean existsByRole_RoleIdAndMenu_MenuId(Long roleId, Long menuId);

    /** All menu IDs accessible by a role */
    @Query("SELECT rm.menu.menuId FROM RoleMenuMap rm WHERE rm.role.roleId = :roleId")
    List<Long> findMenuIdsByRoleId(@Param("roleId") Long roleId);
}