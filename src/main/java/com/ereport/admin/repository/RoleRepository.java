package com.ereport.admin.repository;

import com.ereport.admin.entity.Role;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RoleRepository extends JpaRepository<Role, Long> {

    List<Role> findByApplication_AppIdOrderByRoleNameAsc(Long appId);

    List<Role> findAllByOrderByApplication_AppNameAscRoleNameAsc();

    boolean existsByApplication_AppIdAndRoleNameIgnoreCase(Long appId, String roleName);

    boolean existsByApplication_AppIdAndRoleNameIgnoreCaseAndRoleIdNot(
            Long appId, String roleName, Long excludeRoleId);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role.roleId = :roleId AND u.isDeleted = 'N'")
    Long countUsersByRoleId(@Param("roleId") Long roleId);
}