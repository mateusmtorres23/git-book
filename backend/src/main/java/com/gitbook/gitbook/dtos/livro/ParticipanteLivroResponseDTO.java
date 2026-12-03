package com.gitbook.gitbook.dtos.livro;

import com.gitbook.gitbook.models.enums.CargoColab;

import java.util.UUID;

public record ParticipanteLivroResponseDTO(
        UUID idUsuario,
        String nomeUsuario,
        String email,
        CargoColab papel
) {
}
