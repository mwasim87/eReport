package com.ereport.admin.config;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.*;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.security.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;

import java.util.List;

/**
 * SpringDoc / OpenAPI 3 configuration.
 *
 * Swagger UI: http://localhost:8080/ereport/swagger-ui.html
 * API docs:   http://localhost:8080/ereport/api-docs
 *
 * The X-User-Id header is declared as a global security scheme so that
 * every endpoint shows it in the Swagger "Authorize" dialog.
 * In production replace with a proper JWT Bearer scheme.
 */
@Configuration
public class OpenApiConfig {

    @Value("${server.servlet.context-path:/ereport}")
    private String contextPath;

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("eReport Analytics — Admin Module API")
                .description("""
                    REST APIs for the eReport Analytics Admin Module.

                    **Entity hierarchy (business rules):**
                    1. **Application** is the ROOT entity — create it first.
                    2. Every **Menu** must be linked to an Application.
                    3. **Roles** are created per Application.
                    4. **Users** are assigned to Roles.
                    5. Menu access is controlled via Roles (RBAC).
                    6. A single common **Audit Log** tracks all entity changes.

                    **Auth:** Pass the caller's userId in the `X-User-Id` header.
                    In production this will be replaced by a JWT bearer token.
                    """)
                .version("2.0.0")
                .contact(new Contact()
                    .name("eReport Analytics Team")
                    .email("admin@tisco.bh"))
                .license(new License()
                    .name("Proprietary — Tasheelat Insurance (TISCO)")))

            .servers(List.of(
                new Server().url(contextPath).description("Current environment")))

            // Global header security scheme for X-User-Id
            .addSecurityItem(new SecurityRequirement().addList("X-User-Id"))
            .components(new Components()
                .addSecuritySchemes("X-User-Id",
                    new SecurityScheme()
                        .type(SecurityScheme.Type.APIKEY)
                        .in(SecurityScheme.In.HEADER)
                        .name("X-User-Id")
                        .description("Caller's user ID — e.g. MSHEHABI")));
    }
}
