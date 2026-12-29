package com.tripsync.auth;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

@SpringBootTest
public abstract class IntegrationTestBase {

    private static final String TEST_DATABASE_URL = System.getenv("TEST_DATABASE_URL");
    private static final boolean USE_EXTERNAL_DATABASE = TEST_DATABASE_URL != null
            && !TEST_DATABASE_URL.isBlank();
    private static final PostgreSQLContainer<?> POSTGRES = USE_EXTERNAL_DATABASE ? null
            : new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("tripsync")
                    .withUsername("tripsync")
                    .withPassword("tripsync_test");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        if (USE_EXTERNAL_DATABASE) {
            registry.add("spring.datasource.url", () -> TEST_DATABASE_URL);
            registry.add("spring.datasource.username", () -> requiredValue("TEST_DATABASE_USERNAME"));
            registry.add("spring.datasource.password", () -> valueOrDefault(
                    System.getenv("TEST_DATABASE_PASSWORD"), ""));
        } else {
            POSTGRES.start();
            Runtime.getRuntime().addShutdownHook(new Thread(POSTGRES::stop));
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES::getUsername);
            registry.add("spring.datasource.password", POSTGRES::getPassword);
        }
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("app.jwt.secret", () -> "dGVzdC1zZWNyZXQta2V5LWZvci10ZXN0aW5nLXB1cnBvc2VzLW9ubHktMzItY2hhcnM");
    }

    private static String valueOrDefault(String value, String defaultValue) {
        return value == null ? defaultValue : value;
    }

    private static String requiredValue(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " must be set when TEST_DATABASE_URL is configured");
        }
        return value;
    }
}
