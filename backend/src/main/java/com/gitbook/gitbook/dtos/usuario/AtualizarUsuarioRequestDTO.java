package com.gitbook.gitbook.dtos.usuario;

import com.gitbook.gitbook.validation.SenhaNoLimiteBcrypt;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AtualizarUsuarioRequestDTO(
        @NotBlank @Size(max = 100) String nomeUsuario,
        @NotBlank @Email @Size(max = 100) String email,
        @Size(min = 8) @Pattern(regexp = "(?sU).*\\S.*") @SenhaNoLimiteBcrypt String senha,
        @SenhaNoLimiteBcrypt String senhaAtual
) {}
