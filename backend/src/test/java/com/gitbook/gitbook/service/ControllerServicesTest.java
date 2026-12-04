package com.gitbook.gitbook.service;

import com.gitbook.gitbook.service.support.AcessoLivroService;
import com.gitbook.gitbook.service.support.VersionamentoService;
import com.gitbook.gitbook.service.implementations.*;
import com.gitbook.gitbook.service.exceptions.*;
import com.gitbook.gitbook.repository.*;
import com.gitbook.gitbook.models.*;
import com.gitbook.gitbook.models.enums.*;
import com.gitbook.gitbook.dtos.colaboraEm.*;
import com.gitbook.gitbook.dtos.deadline.*;
import com.gitbook.gitbook.dtos.usuario.AtualizarUsuarioRequestDTO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ControllerServicesTest {
    private final UUID id = UUID.randomUUID();
    private final UUID outro = UUID.randomUUID();
    private final ColaboraEmRepository colaboracoes = mock(ColaboraEmRepository.class);
    private final DeadlineRepository deadlines = mock(DeadlineRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final LivroRepository livros = mock(LivroRepository.class);
    private final ConteudoCapituloRepository conteudos = mock(ConteudoCapituloRepository.class);
    private final ColaboraEmServiceImpl colab = new ColaboraEmServiceImpl(colaboracoes, usuarios,
            new AcessoLivroService(livros, usuarios, colaboracoes));
    private final DeadlineServiceImpl deadline = new DeadlineServiceImpl(deadlines, usuarios,
            new AcessoLivroService(livros, usuarios, colaboracoes), colaboracoes);

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void exigeSenhaAtualParaTrocarCredenciais(boolean trocarSenha) {
        var encoder = new BCryptPasswordEncoder(4);
        var sessoes = mock(SessaoAuthService.class);
        var servico = new UsuarioServiceImpl(usuarios, encoder, sessoes);
        var usuario = new Usuario();
        String emailOriginal = "original@example.com";
        String senhaOriginal = "SenhaAtual123";
        String hashOriginal = encoder.encode(senhaOriginal);
        usuario.setNomeUsuario("Nome original");
        usuario.setEmail(emailOriginal);
        usuario.setSenhaHash(hashOriginal);
        when(usuarios.findByIdForUpdate(id)).thenReturn(Optional.of(usuario));
        when(usuarios.saveAndFlush(usuario)).thenReturn(usuario);
        String email = trocarSenha ? emailOriginal : "novo@example.com";
        String senha = trocarSenha ? "OutraSenha123" : null;

        assertThrows(AccessDeniedException.class, () -> servico.atualizarUsuario(id,
                new AtualizarUsuarioRequestDTO("Nome atualizado", email, senha, null)));
        assertThrows(AccessDeniedException.class, () -> servico.atualizarUsuario(id,
                new AtualizarUsuarioRequestDTO("Nome atualizado", email, senha, "Incorreta123")));
        assertThrows(AccessDeniedException.class, () -> servico.atualizarUsuario(id,
                new AtualizarUsuarioRequestDTO("Nome atualizado", emailOriginal, senhaOriginal, null)));
        assertEquals("Nome original", usuario.getNomeUsuario());
        assertEquals(emailOriginal, usuario.getEmail());
        assertEquals(hashOriginal, usuario.getSenhaHash());
        verify(usuarios, never()).saveAndFlush(any());
        verifyNoInteractions(sessoes);

        servico.atualizarUsuario(id, new AtualizarUsuarioRequestDTO("Nome atualizado", email, senha, senhaOriginal));
        assertEquals(email, usuario.getEmail());
        assertTrue(encoder.matches(trocarSenha ? senha : senhaOriginal, usuario.getSenhaHash()));
        verify(usuarios).saveAndFlush(usuario);
        verify(sessoes, times(trocarSenha ? 1 : 0)).revogarSessoesDoUsuario(id);
    }

    @Test void recursosAusentesLançamExcecaoEspecifica() {
        when(usuarios.findById(outro)).thenReturn(Optional.of(mock(Usuario.class)));
        assertThrows(RecursoNaoEncontradoException.class, () -> colab.buscarPorId(id, outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> colab.remover(id, outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> colab.atualizarCargo(id, new ColaboraEmUpdateRequestDTO(CargoColab.REVISOR), outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.buscarPorId(id, outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.remover(id, outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.atualizar(id, new DeadlineUpdateRequestDTO(id, "Título", null, LocalDateTime.now()), outro));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.atualizarStatus(id, new DeadlineStatusRequestDTO(StatusTask.CONCLUIDA), outro));
        var historico = new ConteudoCapituloServiceImpl(conteudos, mock(CapituloRepository.class),
                mock(VersionamentoService.class), new AcessoLivroService(livros, usuarios, colaboracoes));
        assertThrows(RecursoNaoEncontradoException.class, () -> historico.buscarPorId(id, outro));
    }

    @Test void referenciasAusentesNaoSaoAceitas() {
        var pedido = new ColaboraEmRequestDTO(id, id, CargoColab.ESCRITOR);
        var tarefa = new DeadlineRequestDTO(id, id, "Título", null, LocalDateTime.now());
        assertThrows(RecursoNaoEncontradoException.class, () -> colab.cadastrar(pedido, id));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.cadastrar(tarefa, id));
        when(usuarios.findById(id)).thenReturn(Optional.of(mock(Usuario.class)));
        assertThrows(RecursoNaoEncontradoException.class, () -> colab.cadastrar(pedido, id));
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.cadastrar(tarefa, id));
        Usuario dono = mock(Usuario.class);
        Livro livro = mock(Livro.class);
        when(dono.getIdUsuario()).thenReturn(outro);
        when(livro.getDono()).thenReturn(dono);
        when(usuarios.findById(outro)).thenReturn(Optional.of(dono));
        when(livros.findByIdForUpdate(id)).thenReturn(Optional.of(livro));
        when(deadlines.findIdLivroByIdDeadline(id)).thenReturn(Optional.of(id));
        when(deadlines.findById(id)).thenReturn(Optional.of(mock(Deadline.class)));
        when(usuarios.findById(id)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> deadline.atualizar(id, new DeadlineUpdateRequestDTO(id, "Título", null, LocalDateTime.now()), outro));
    }

    @Test void duplicidadeEDonoGeramConflito() {
        when(colaboracoes.existsByUsuario_IdUsuarioAndLivro_IdLivro(id, id)).thenReturn(true);
        Usuario dono = mock(Usuario.class);
        Livro livro = mock(Livro.class);
        ColaboraEm registro = mock(ColaboraEm.class);
        when(dono.getIdUsuario()).thenReturn(id);
        when(livro.getDono()).thenReturn(dono);
        when(usuarios.findById(id)).thenReturn(Optional.of(dono));
        when(livros.findByIdForUpdate(id)).thenReturn(Optional.of(livro));
        when(colaboracoes.findIdLivroByIdColaboracao(id)).thenReturn(Optional.of(id));
        when(registro.getUsuario()).thenReturn(dono);
        when(registro.getLivro()).thenReturn(livro);
        when(colaboracoes.findById(id)).thenReturn(Optional.of(registro));
        assertThrows(ConflitoNegocioException.class, () -> colab.cadastrar(new ColaboraEmRequestDTO(id, id, CargoColab.ESCRITOR), id));
        assertThrows(ConflitoNegocioException.class, () -> colab.atualizarCargo(id, new ColaboraEmUpdateRequestDTO(CargoColab.GESTOR), id));
        assertThrows(ConflitoNegocioException.class, () -> colab.remover(id, id));
        verify(colaboracoes, never()).delete(any());
    }

    @Test void usuarioSemVinculoECargoIncompativelSaoInvalidos() {
        Usuario usuario = mock(Usuario.class);
        Usuario dono = mock(Usuario.class);
        Livro livro = mock(Livro.class);
        when(usuario.getIdUsuario()).thenReturn(id);
        when(dono.getIdUsuario()).thenReturn(outro);
        when(livro.getDono()).thenReturn(dono);
        when(usuarios.findById(id)).thenReturn(Optional.of(usuario));
        when(livros.findById(id)).thenReturn(Optional.of(livro));
        when(usuarios.findById(outro)).thenReturn(Optional.of(dono));
        when(livros.findByIdForUpdate(id)).thenReturn(Optional.of(livro));
        assertThrows(IllegalArgumentException.class, () -> colab.cadastrar(new ColaboraEmRequestDTO(id, id, CargoColab.GESTOR), outro));
        assertThrows(IllegalArgumentException.class, () -> deadline.cadastrar(new DeadlineRequestDTO(id, id, "Título", null, LocalDateTime.now()), outro));
        Deadline registro = mock(Deadline.class);
        when(registro.getLivro()).thenReturn(livro);
        when(deadlines.findById(id)).thenReturn(Optional.of(registro));
        when(deadlines.findIdLivroByIdDeadline(id)).thenReturn(Optional.of(id));
        assertThrows(IllegalArgumentException.class, () -> deadline.atualizar(id, new DeadlineUpdateRequestDTO(id, "Título", null, LocalDateTime.now()), outro));
    }

    @Test void putSubstituiDescricaoEPreservaLivroEStatus() {
        Usuario usuario = mock(Usuario.class);
        Livro livro = mock(Livro.class);
        when(usuario.getIdUsuario()).thenReturn(id);
        when(livro.getDono()).thenReturn(usuario);
        Deadline registro = new Deadline(usuario, livro, "Antes", "Descrição", LocalDateTime.now());
        registro.atualizarStatus(StatusTask.CONCLUIDA);
        when(deadlines.findById(id)).thenReturn(Optional.of(registro));
        when(deadlines.findIdLivroByIdDeadline(id)).thenReturn(Optional.of(id));
        when(livros.findByIdForUpdate(id)).thenReturn(Optional.of(livro));
        when(usuarios.findById(id)).thenReturn(Optional.of(usuario));
        when(deadlines.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        var resposta = deadline.atualizar(id, new DeadlineUpdateRequestDTO(id, "Depois", null, LocalDateTime.now()), id);
        assertNull(resposta.descricao());
        assertEquals("Depois", resposta.titulo());
        assertEquals(StatusTask.CONCLUIDA, resposta.status());
        assertSame(livro, registro.getLivro());
    }
}
