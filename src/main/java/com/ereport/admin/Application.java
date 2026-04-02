package com.ereport.admin;

import java.net.InetAddress;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;

import lombok.extern.slf4j.Slf4j;

/**
 * eReport Analytics — Admin Module
 * Spring Boot entry point.
 *
 * Start with:
 *   java -jar ereport-admin.jar --DB_PASSWORD=<secret>
 *
 * Swagger UI (once running):
 *   http://localhost:8080/ereport/swagger-ui.html
 */
@SpringBootApplication
@Slf4j
public class EreportAdminApplication {

    private final Environment env;

    public EreportAdminApplication(Environment env) {
        this.env = env;
    }

    public static void main(String[] args) {
        SpringApplication.run(EreportAdminApplication.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() throws Exception {
        String host    = InetAddress.getLocalHost().getHostAddress();
        String port    = env.getProperty("server.port", "8080");
        String context = env.getProperty("server.servlet.context-path", "/ereport");
        String profile = String.join(", ", env.getActiveProfiles().length > 0
            ? env.getActiveProfiles() : new String[]{"default"});

        log.info("""

            ╔══════════════════════════════════════════════════════════════╗
            ║   eReport Analytics — Admin Module  ·  Spring Boot 3        ║
            ╠══════════════════════════════════════════════════════════════╣
            ║  Local   : http://localhost:{}{}                        ║
            ║  Network : http://{}:{}{}                               ║
            ║  Swagger : http://localhost:{}{}swagger-ui.html         ║
            ║  Profile : {}                                           ║
            ╚══════════════════════════════════════════════════════════════╝
            """,
            port, context,
            host, port, context,
            port, context,
            profile);
    }
}
