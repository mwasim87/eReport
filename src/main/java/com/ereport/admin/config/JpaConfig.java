package com.ereport.admin.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.*;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import javax.sql.DataSource;
import java.util.Properties;

/**
 * JPA / DataSource configuration.
 *
 * All values are externalised to application.yml / environment variables.
 * The Oracle driver and dialect are configured to align with:
 *   - TAB_EREPORT_* table names (uppercase, Oracle convention)
 *   - VARCHAR2(1) 'Y'/'N' boolean columns
 *   - TIMESTAMP columns for audit trail
 *
 * HikariCP pool settings are tuned for an Oracle 19c connection.
 */
@Configuration
@EnableTransactionManagement
@EnableJpaRepositories(basePackages = "com.ereport.admin.repository")
public class JpaConfig {

    // ── DataSource ────────────────────────────────────────────────────────────

    @Value("${spring.datasource.url}")
    private String jdbcUrl;

    @Value("${spring.datasource.username}")
    private String username;

    @Value("${spring.datasource.password}")
    private String password;

    @Value("${spring.datasource.hikari.maximum-pool-size:20}")
    private int maxPoolSize;

    @Value("${spring.datasource.hikari.minimum-idle:5}")
    private int minIdle;

    @Value("${spring.datasource.hikari.connection-timeout:30000}")
    private long connectionTimeout;

    @Value("${spring.datasource.hikari.idle-timeout:600000}")
    private long idleTimeout;

    @Value("${spring.datasource.hikari.max-lifetime:1800000}")
    private long maxLifetime;

    @Bean
    @Primary
    public DataSource dataSource() {
        HikariConfig cfg = new HikariConfig();
        cfg.setJdbcUrl(jdbcUrl);
        cfg.setUsername(username);
        cfg.setPassword(password);
        cfg.setDriverClassName("oracle.jdbc.OracleDriver");
        cfg.setMaximumPoolSize(maxPoolSize);
        cfg.setMinimumIdle(minIdle);
        cfg.setConnectionTimeout(connectionTimeout);
        cfg.setIdleTimeout(idleTimeout);
        cfg.setMaxLifetime(maxLifetime);
        cfg.setConnectionTestQuery("SELECT 1 FROM DUAL");
        cfg.setPoolName("eReport-HikariPool");
        // Oracle performance
        cfg.addDataSourceProperty("cachePrepStmts", "true");
        cfg.addDataSourceProperty("prepStmtCacheSize", "250");
        cfg.addDataSourceProperty("prepStmtCacheSqlLimit", "2048");
        return new HikariDataSource(cfg);
    }

    // ── JPA EntityManagerFactory ──────────────────────────────────────────────

    @Bean
    @Primary
    public LocalContainerEntityManagerFactoryBean entityManagerFactory(DataSource ds) {
        LocalContainerEntityManagerFactoryBean em = new LocalContainerEntityManagerFactoryBean();
        em.setDataSource(ds);
        em.setPackagesToScan("com.ereport.admin.entity");

        HibernateJpaVendorAdapter adapter = new HibernateJpaVendorAdapter();
        adapter.setShowSql(false);
        em.setJpaVendorAdapter(adapter);
        em.setJpaProperties(hibernateProperties());
        return em;
    }

    @Bean
    @Primary
    public PlatformTransactionManager transactionManager(
            LocalContainerEntityManagerFactoryBean emf) {
        JpaTransactionManager tm = new JpaTransactionManager();
        tm.setEntityManagerFactory(emf.getObject());
        return tm;
    }

    // ── Hibernate properties ──────────────────────────────────────────────────

    private Properties hibernateProperties() {
        Properties p = new Properties();
        p.setProperty("hibernate.dialect",
            "org.hibernate.dialect.OracleDialect");
        // DDL: none — schema managed by DDL scripts
        p.setProperty("hibernate.hbm2ddl.auto", "none");
        // Naming: preserve exact column names defined in @Column annotations
        p.setProperty("hibernate.physical_naming_strategy",
            "org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl");
        p.setProperty("hibernate.implicit_naming_strategy",
            "org.hibernate.boot.model.naming.ImplicitNamingStrategyLegacyJpaImpl");
        p.setProperty("hibernate.format_sql",       "false");
        p.setProperty("hibernate.use_sql_comments",  "false");
        p.setProperty("hibernate.jdbc.batch_size",   "30");
        p.setProperty("hibernate.order_inserts",     "true");
        p.setProperty("hibernate.order_updates",     "true");
        // Oracle-specific: use sequences, not identity columns
        p.setProperty("hibernate.id.new_generator_mappings", "true");
        // Timezone: store all timestamps as UTC
        p.setProperty("hibernate.jdbc.time_zone", "UTC");
        return p;
    }
}
