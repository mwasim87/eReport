package com.ereport.admin.repository;

import com.ereport.admin.entity.User;
import com.ereport.admin.entity.User.UserStatus;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsernameIgnoreCase(String username);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCaseAndUserIdNot(String username, Long excludeUserId);

    boolean existsByEmailIgnoreCaseAndUserIdNot(String email, Long excludeUserId);

    List<User> findByRole_RoleIdOrderByFirstNameAscLastNameAsc(Long roleId);

    long countByUserStatus(UserStatus status);

    /**
     * Paginated search with multi-param filtering.
     * All params are optional — NULL means "no filter on that column".
     */
    @Query("""
        SELECT u FROM User u
        WHERE u.isDeleted = 'N'
          AND (:appId  IS NULL OR u.application.appId = :appId)
          AND (:roleId IS NULL OR u.role.roleId       = :roleId)
          AND (:status IS NULL OR u.userStatus        = :status)
          AND (:search IS NULL
               OR LOWER(u.firstName) LIKE LOWER(CONCAT('%',:search,'%'))
               OR LOWER(u.lastName)  LIKE LOWER(CONCAT('%',:search,'%'))
               OR LOWER(u.username)  LIKE LOWER(CONCAT('%',:search,'%'))
               OR LOWER(u.email)     LIKE LOWER(CONCAT('%',:search,'%')))
        """)
    Page<User> searchUsers(
        @Param("appId")  Long appId,
        @Param("roleId") Long roleId,
        @Param("status") UserStatus status,
        @Param("search") String search,
        Pageable pageable
    );
}
