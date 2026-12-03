package com.gitbook.gitbook.config;

import org.springframework.test.context.DynamicPropertyRegistry;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;

public final class JwtTestProperties {
    private static final Path ARQUIVO_PUBLICA;
    private static final Path ARQUIVO_PRIVADA;

    static {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair pair = generator.generateKeyPair();

            Path dir = Files.createTempDirectory("gitbook-jwt-test-");
            ARQUIVO_PUBLICA = dir.resolve("public.pem");
            ARQUIVO_PRIVADA = dir.resolve("private.pem");

            Files.writeString(ARQUIVO_PUBLICA, formatarPem("PUBLIC KEY", pair.getPublic().getEncoded()));
            Files.writeString(ARQUIVO_PRIVADA, formatarPem("PRIVATE KEY", pair.getPrivate().getEncoded()));

            ARQUIVO_PUBLICA.toFile().deleteOnExit();
            ARQUIVO_PRIVADA.toFile().deleteOnExit();
            dir.toFile().deleteOnExit();
        } catch (IOException | java.security.GeneralSecurityException erro) {
            throw new IllegalStateException("Falha ao preparar chaves RSA temporárias para os testes.", erro);
        }
    }

    private JwtTestProperties() {
    }

    public static void registrar(DynamicPropertyRegistry registry) {
        registry.add("GITBOOK_JWT_CHAVE_PUBLICA", () -> ARQUIVO_PUBLICA.toAbsolutePath().toString());
        registry.add("GITBOOK_JWT_CHAVE_PRIVADA", () -> ARQUIVO_PRIVADA.toAbsolutePath().toString());
        registry.add("GITBOOK_JWT_EMISSOR", () -> "http://localhost:8080");
        registry.add("GITBOOK_JWT_AUDIENCIA", () -> "gitbook-api");
    }

    private static String formatarPem(String tipo, byte[] der) {
        String base64 = Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(der);
        return "-----BEGIN " + tipo + "-----\n" + base64 + "\n-----END " + tipo + "-----\n";
    }
}
