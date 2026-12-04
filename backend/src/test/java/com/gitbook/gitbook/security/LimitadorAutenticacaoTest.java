package com.gitbook.gitbook.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;

import static com.gitbook.gitbook.security.LimitadorLogin.Operacao.CADASTRO;
import static com.gitbook.gitbook.security.LimitadorLogin.Operacao.LOGIN;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LimitadorAutenticacaoTest {
    @Test
    void separaCotasPorClienteEOperacaoERenovaJanela() {
        var relogio = mock(Clock.class);
        when(relogio.instant()).thenReturn(Instant.parse("2026-01-01T12:00:30Z"));
        var limitador = new LimitadorLogin(relogio);
        var resolvedor = new ResolvedorIpCliente("192.0.2.10, 192.0.2.11");
        String primeiro = resolvedor.resolver(requisicao("192.0.2.10", "198.51.100.1, 192.0.2.11"));
        String segundo = resolvedor.resolver(requisicao("192.0.2.10", "198.51.100.2, 192.0.2.11"));

        for (int i = 0; i < 5; i++) limitador.verificar(primeiro, CADASTRO);
        assertThrows(ResponseStatusException.class, () -> limitador.verificar(primeiro, CADASTRO));
        for (int i = 0; i < 20; i++) limitador.verificar(primeiro, LOGIN);
        assertThrows(ResponseStatusException.class, () -> limitador.verificar(primeiro, LOGIN));
        limitador.verificar(segundo, CADASTRO);
        limitador.verificar(segundo, LOGIN);

        when(relogio.instant()).thenReturn(Instant.parse("2026-01-01T12:01:00Z"));
        limitador.verificar(primeiro, CADASTRO);
        limitador.verificar(primeiro, LOGIN);
    }

    @Test
    void confiaApenasNoTrechoDaCadeiaConfirmadoPelosProxies() {
        var resolvedor = new ResolvedorIpCliente("192.0.2.10, 192.0.2.11");
        assertEquals("198.51.100.2", resolvedor.resolver(requisicao(
                "192.0.2.10", "203.0.113.9, 198.51.100.2, 192.0.2.11")));
        assertEquals("198.51.100.2", resolvedor.resolver(requisicao("198.51.100.2", "203.0.113.9")));
        assertEquals("192.0.2.10", resolvedor.resolver(requisicao("192.0.2.10", "198.51.100.2, inválido")));
        assertEquals("192.0.2.10", new ResolvedorIpCliente("").resolver(
                requisicao("192.0.2.10", "198.51.100.2")));
    }

    private MockHttpServletRequest requisicao(String remoto, String encaminhado) {
        var request = new MockHttpServletRequest();
        request.setRemoteAddr(remoto);
        request.addHeader("X-Forwarded-For", encaminhado);
        return request;
    }
}
