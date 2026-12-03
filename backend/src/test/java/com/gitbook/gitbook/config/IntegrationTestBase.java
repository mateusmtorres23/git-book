package com.gitbook.gitbook.config;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
@ActiveProfiles("test")
@Import(PostgresTestConfiguration.class)
public abstract class IntegrationTestBase {

    @DynamicPropertySource
    static void configurarJwt(DynamicPropertyRegistry registry) {
        JwtTestProperties.registrar(registry);
    }
}
