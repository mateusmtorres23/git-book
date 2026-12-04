package com.gitbook.gitbook.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class ResolvedorIpCliente {
    private final Set<String> proxiesConfiaveis;

    public ResolvedorIpCliente(@Value("${gitbook.auth.proxies-confiaveis:}") String proxies) {
        proxiesConfiaveis = Arrays.stream(proxies.split(","))
                .map(String::strip)
                .filter(ip -> !ip.isEmpty())
                .map(ip -> {
                    String normalizado = normalizarIp(ip);
                    if (normalizado == null) {
                        throw new IllegalArgumentException("Configure os proxies confiáveis com endereços IP literais.");
                    }
                    return normalizado;
                })
                .collect(Collectors.toUnmodifiableSet());
    }

    public String resolver(HttpServletRequest request) {
        String remoto = normalizarIp(request.getRemoteAddr());
        if (remoto == null) return request.getRemoteAddr();
        if (!proxiesConfiaveis.contains(remoto)) return remoto;

        var cabecalhos = request.getHeaders("X-Forwarded-For");
        if (!cabecalhos.hasMoreElements()) return remoto;
        String cadeia = cabecalhos.nextElement();
        if (cabecalhos.hasMoreElements() || cadeia.length() > 2048) return remoto;

        String[] hops = cadeia.split(",", -1);
        for (int i = hops.length - 1; i >= 0; i--) {
            String ip = normalizarIp(hops[i].strip());
            if (ip == null) return remoto;
            if (!proxiesConfiaveis.contains(ip)) return ip;
        }
        return remoto;
    }

    private static String normalizarIp(String ip) {
        if (ip == null) return null;
        try {
            if (ip.contains(":") && ip.matches("[0-9a-fA-F:.]+")) {
                return InetAddress.getByName(ip).getHostAddress();
            }
            if (!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) return null;
            String[] octetos = ip.split("\\.");
            byte[] endereco = new byte[4];
            for (int i = 0; i < endereco.length; i++) {
                int octeto = Integer.parseInt(octetos[i]);
                if (octeto > 255) return null;
                endereco[i] = (byte) octeto;
            }
            return InetAddress.getByAddress(endereco).getHostAddress();
        } catch (UnknownHostException erro) {
            return null;
        }
    }
}
