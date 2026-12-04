package com.gitbook.gitbook.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;

@Component
public class LimitadorLogin {
    private static final int MAXIMO_DE_ORIGENS = 4096;

    private final Clock relogio;
    private final Map<String, Integer> logins = new HashMap<>();
    private final Map<String, Integer> cadastros = new HashMap<>();
    private Instant janela = Instant.EPOCH;

    public LimitadorLogin() {
        this(Clock.systemUTC());
    }

    LimitadorLogin(Clock relogio) {
        this.relogio = relogio;
    }

    public synchronized void verificar(String origem, Operacao operacao) {
        Instant minutoAtual = relogio.instant().truncatedTo(ChronoUnit.MINUTES);
        if (!minutoAtual.equals(janela)) {
            logins.clear();
            cadastros.clear();
            janela = minutoAtual;
        }
        Map<String, Integer> tentativas = operacao == Operacao.LOGIN ? logins : cadastros;
        int total = tentativas.getOrDefault(origem, 0);
        if (total >= operacao.limite || (total == 0 && tentativas.size() >= MAXIMO_DE_ORIGENS)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas de " + operacao.rotulo + ". Tente novamente em instantes.");
        }
        tentativas.put(origem, total + 1);
    }

    public enum Operacao {
        LOGIN(20, "login"),
        CADASTRO(5, "cadastro");

        private final int limite;
        private final String rotulo;

        Operacao(int limite, String rotulo) {
            this.limite = limite;
            this.rotulo = rotulo;
        }
    }
}
