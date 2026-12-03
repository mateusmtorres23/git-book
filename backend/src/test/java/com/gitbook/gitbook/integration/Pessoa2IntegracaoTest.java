package com.gitbook.gitbook.integration;

import com.gitbook.gitbook.config.IntegrationTestBase;
import com.gitbook.gitbook.dtos.branch.BranchRequestDTO;
import com.gitbook.gitbook.dtos.branch.BranchResponseDTO;
import com.gitbook.gitbook.dtos.capitulo.ConteudoCapituloRequestDTO;
import com.gitbook.gitbook.dtos.colaboraEm.ColaboraEmRequestDTO;
import com.gitbook.gitbook.dtos.commit.CommitRequestDTO;
import com.gitbook.gitbook.dtos.deadline.DeadlineRequestDTO;
import com.gitbook.gitbook.dtos.deadline.DeadlineStatusRequestDTO;
import com.gitbook.gitbook.dtos.deadline.DeadlineUpdateRequestDTO;
import com.gitbook.gitbook.dtos.livro.LivroRequestDTO;
import com.gitbook.gitbook.dtos.livro.LivroResponseDTO;
import com.gitbook.gitbook.dtos.pullrequest.PullRequestRequestDTO;
import com.gitbook.gitbook.dtos.usuario.UsuarioRequestDTO;
import com.gitbook.gitbook.dtos.usuario.UsuarioResponseDTO;
import com.gitbook.gitbook.models.enums.CargoColab;
import com.gitbook.gitbook.models.enums.StatusPullRequest;
import com.gitbook.gitbook.models.enums.StatusTask;
import com.gitbook.gitbook.service.*;
import com.gitbook.gitbook.service.exceptions.ConflitoVersionamentoException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class Pessoa2IntegracaoTest extends IntegrationTestBase {

    @Autowired private UsuarioService usuarioService;
    @Autowired private LivroService livroService;
    @Autowired private ColaboraEmService colaboraEmService;
    @Autowired private BranchService branchService;
    @Autowired private CommitService commitService;
    @Autowired private PullRequestService pullRequestService;
    @Autowired private DeadlineService deadlineService;

    private record Cenario(
            UsuarioResponseDTO gestor,
            UsuarioResponseDTO escritor,
            UsuarioResponseDTO escritor2,
            UsuarioResponseDTO revisor,
            UsuarioResponseDTO estranho,
            LivroResponseDTO livro,
            BranchResponseDTO main
    ) {}

    private Cenario criarCenario() {
        String sufixo = UUID.randomUUID().toString().substring(0, 8);
        var gestor = usuarioService.cadastrarUsuario(new UsuarioRequestDTO("Gestor", "gestor-" + sufixo + "@test.com", "SenhaForte123!"));
        var escritor = usuarioService.cadastrarUsuario(new UsuarioRequestDTO("Escritor 1", "esc1-" + sufixo + "@test.com", "SenhaForte123!"));
        var escritor2 = usuarioService.cadastrarUsuario(new UsuarioRequestDTO("Escritor 2", "esc2-" + sufixo + "@test.com", "SenhaForte123!"));
        var revisor = usuarioService.cadastrarUsuario(new UsuarioRequestDTO("Revisor", "rev-" + sufixo + "@test.com", "SenhaForte123!"));
        var estranho = usuarioService.cadastrarUsuario(new UsuarioRequestDTO("Estranho", "est-" + sufixo + "@test.com", "SenhaForte123!"));

        var livro = livroService.criarLivro(gestor.idUsuario(), new LivroRequestDTO("Obra " + sufixo, "Descricao"));
        colaboraEmService.cadastrar(new ColaboraEmRequestDTO(null, livro.idLivro(), CargoColab.ESCRITOR, escritor.email()), gestor.idUsuario());
        colaboraEmService.cadastrar(new ColaboraEmRequestDTO(null, livro.idLivro(), CargoColab.ESCRITOR, escritor2.email()), gestor.idUsuario());
        colaboraEmService.cadastrar(new ColaboraEmRequestDTO(null, livro.idLivro(), CargoColab.REVISOR, revisor.email()), gestor.idUsuario());

        var main = branchService.listarPorLivro(livro.idLivro(), gestor.idUsuario()).stream()
                .filter(BranchResponseDTO::main)
                .findFirst()
                .orElseThrow();

        return new Cenario(gestor, escritor, escritor2, revisor, estranho, livro, main);
    }

    @Test
    void branchesValidamPermissoesNomeReservadoEDuplicidade() {
        var c = criarCenario();

        var branch = branchService.criar(c.livro.idLivro(), new BranchRequestDTO("writer/cap1", null), c.escritor.idUsuario());
        assertEquals("writer/cap1", branch.nome());
        assertFalse(branch.main());

        assertThrows(AccessDeniedException.class,
                () -> branchService.criar(c.livro.idLivro(), new BranchRequestDTO("rev/branch", null), c.revisor.idUsuario()));
        assertThrows(IllegalArgumentException.class,
                () -> branchService.criar(c.livro.idLivro(), new BranchRequestDTO("MAIN", null), c.gestor.idUsuario()));
        assertThrows(ConflitoVersionamentoException.class,
                () -> branchService.criar(c.livro.idLivro(), new BranchRequestDTO("writer/cap1", null), c.gestor.idUsuario()));
        assertThrows(AccessDeniedException.class,
                () -> branchService.listarPorLivro(c.livro.idLivro(), c.estranho.idUsuario()));
    }

    @Test
    void commitsPermitemCriarEditarReordenarExcluirEProtegemMainConflitoEPermissoes() {
        var c = criarCenario();
        var branch = branchService.criar(c.livro.idLivro(), new BranchRequestDTO("writer/edicao", null), c.escritor.idUsuario());
        var capNovo = new ConteudoCapituloRequestDTO(null, "Cap 1", 1, "Texto inicial", false);

        // Ninguém (nem o Gestor) pode commitar diretamente na main
        assertThrows(AccessDeniedException.class,
                () -> commitService.criar(c.main.idBranch(), new CommitRequestDTO("direto na main", null, List.of(capNovo)), c.gestor.idUsuario()));

        // Outro escritor não pode escrever na branch alheia
        assertThrows(AccessDeniedException.class,
                () -> commitService.criar(branch.idBranch(), new CommitRequestDTO("invasao", null, List.of(capNovo)), c.escritor2.idUsuario()));

        // Commit 1: cria 2 capítulos
        var cap2Novo = new ConteudoCapituloRequestDTO(null, "Cap 2", 2, "Segundo texto", false);
        var c1 = commitService.criar(branch.idBranch(),
                new CommitRequestDTO("feat: cria cap 1 e 2", null, List.of(capNovo, cap2Novo)),
                c.escritor.idUsuario());

        UUID idCap1 = c1.alteracoes().stream().filter(a -> a.ordem() == 1).findFirst().orElseThrow().idCapitulo();
        UUID idCap2 = c1.alteracoes().stream().filter(a -> a.ordem() == 2).findFirst().orElseThrow().idCapitulo();

        // Commit 2: edita e inverte a ordem (1 <-> 2)
        var c2 = commitService.criar(branch.idBranch(),
                new CommitRequestDTO("refactor: troca ordem", c1.commit().idCommit(), List.of(
                        new ConteudoCapituloRequestDTO(idCap1, "Cap 1", 2, "Texto editado", false),
                        new ConteudoCapituloRequestDTO(idCap2, "Cap 2", 1, "Agora primeiro", false)
                )),
                c.escritor.idUsuario());

        // Conflito 409 ao tentar commitar com idCommitBase antigo (c1)
        assertThrows(ConflitoVersionamentoException.class,
                () -> commitService.criar(branch.idBranch(),
                        new CommitRequestDTO("conflito", c1.commit().idCommit(), List.of(
                                new ConteudoCapituloRequestDTO(idCap1, "Cap 1", 2, "Outro", false)
                        )),
                        c.escritor.idUsuario()));

        // Commit 3: exclui Cap 1 via tombstone
        commitService.criar(branch.idBranch(),
                new CommitRequestDTO("feat: remove cap 1", c2.commit().idCommit(), List.of(
                        new ConteudoCapituloRequestDTO(idCap1, null, null, null, true)
                )),
                c.escritor.idUsuario());

        var atual = branchService.consultarConteudo(branch.idBranch(), c.escritor.idUsuario());
        assertEquals(1, atual.capitulos().size());
        assertEquals(idCap2, atual.capitulos().get(0).idCapitulo());
        assertEquals("Agora primeiro", atual.capitulos().get(0).conteudo());
    }

    @Test
    void historicoPreservaVersoesAnterioresEListaPrsDaBranchEParticipantes() {
        var c = criarCenario();
        var branch = branchService.criar(c.livro.idLivro(), new BranchRequestDTO("writer/hist", null), c.escritor.idUsuario());

        var c1 = commitService.criar(branch.idBranch(),
                new CommitRequestDTO("feat: v1", null, List.of(
                        new ConteudoCapituloRequestDTO(null, "Intro", 1, "Original", false),
                        new ConteudoCapituloRequestDTO(null, "Meio", 2, "Corpo", false)
                )),
                c.escritor.idUsuario());
        UUID idIntro = c1.alteracoes().stream().filter(a -> a.ordem() == 1).findFirst().orElseThrow().idCapitulo();

        commitService.criar(branch.idBranch(),
                new CommitRequestDTO("feat: remove intro", c1.commit().idCommit(), List.of(
                        new ConteudoCapituloRequestDTO(idIntro, null, null, null, true)
                )),
                c.escritor.idUsuario());

        // Histórico mantém os 2 commits e versão antiga continua intacta
        var historico = commitService.listarPorBranch(branch.idBranch(), c.revisor.idUsuario());
        assertEquals(2, historico.size());

        var versaoAntiga = commitService.consultarVersao(c1.commit().idCommit(), c.revisor.idUsuario());
        assertEquals(2, versaoAntiga.capitulos().size());
        assertEquals("Original", versaoAntiga.capitulos().get(0).conteudo());

        // main continua isolada e vazia
        var versaoMain = branchService.consultarConteudo(c.main.idBranch(), c.gestor.idUsuario());
        assertTrue(versaoMain.capitulos().isEmpty());

        // Liga branch aos seus Pull Requests (GET /api/branches/{idBranch}/pull-requests)
        var pr = pullRequestService.criar(new PullRequestRequestDTO(branch.idBranch(), c.main.idBranch(), "PR da branch", "Desc"), c.escritor.idUsuario());
        var prsAbertos = pullRequestService.listarPorBranchOrigem(branch.idBranch(), StatusPullRequest.ABERTA, c.revisor.idUsuario());
        assertEquals(1, prsAbertos.size());
        assertEquals(pr.idPullRequest(), prsAbertos.get(0).idPullRequest());
        assertTrue(pullRequestService.listarPorBranchOrigem(branch.idBranch(), StatusPullRequest.MERGEADA, c.revisor.idUsuario()).isEmpty());

        // Lista de participantes do livro inclui gestor e colaboradores
        var participantes = livroService.listarParticipantes(c.livro.idLivro(), c.escritor.idUsuario());
        assertEquals(4, participantes.size());
        assertEquals(CargoColab.GESTOR, participantes.get(0).papel());
        assertThrows(AccessDeniedException.class,
                () -> livroService.listarParticipantes(c.livro.idLivro(), c.estranho.idUsuario()));
    }

    @Test
    void prazosValidamPermissoesOrdenacaoEConclusaoRemoveAtraso() {
        var c = criarCenario();

        // Apenas Gestor pode criar prazo
        assertThrows(AccessDeniedException.class,
                () -> deadlineService.cadastrar(new DeadlineRequestDTO(
                        c.escritor.idUsuario(), c.livro.idLivro(), "Nao permitido", null, LocalDateTime.now().plusDays(2)),
                        c.escritor.idUsuario()));

        // Cria 2 prazos fora de ordem cronológica para testar ordenação estável
        var prazoMaisLonge = deadlineService.cadastrar(new DeadlineRequestDTO(
                c.escritor.idUsuario(), c.livro.idLivro(), "Prazo B", "Depois", LocalDateTime.now().plusDays(5)),
                c.gestor.idUsuario());
        var prazoAtrasado = deadlineService.cadastrar(new DeadlineRequestDTO(
                c.escritor.idUsuario(), c.livro.idLivro(), "Prazo A", "Vencido", LocalDateTime.now().minusDays(1)),
                c.gestor.idUsuario());

        assertTrue(prazoAtrasado.atrasada());

        // Outro colaborador não pode editar, excluir nem alterar status
        assertThrows(AccessDeniedException.class,
                () -> deadlineService.atualizar(prazoAtrasado.idDeadline(),
                        new DeadlineUpdateRequestDTO(c.escritor.idUsuario(), "Edit", null, LocalDateTime.now().plusDays(1)),
                        c.escritor.idUsuario()));
        assertThrows(AccessDeniedException.class,
                () -> deadlineService.remover(prazoAtrasado.idDeadline(), c.escritor.idUsuario()));
        assertThrows(AccessDeniedException.class,
                () -> deadlineService.atualizarStatus(prazoAtrasado.idDeadline(),
                        new DeadlineStatusRequestDTO(StatusTask.EM_ANDAMENTO), c.revisor.idUsuario()));

        // Responsável atualiza status e conclui -> atrasada vira false
        var emAndamento = deadlineService.atualizarStatus(prazoAtrasado.idDeadline(),
                new DeadlineStatusRequestDTO(StatusTask.EM_ANDAMENTO), c.escritor.idUsuario());
        assertEquals(StatusTask.EM_ANDAMENTO, emAndamento.status());

        var concluido = deadlineService.atualizarStatus(prazoAtrasado.idDeadline(),
                new DeadlineStatusRequestDTO(StatusTask.CONCLUIDA), c.escritor.idUsuario());
        assertEquals(StatusTask.CONCLUIDA, concluido.status());
        assertFalse(concluido.atrasada());

        // Mesmo após UPDATE, ordenação por dataLimite ascendente se mantém
        var lista = deadlineService.listarPorLivro(c.livro.idLivro(), c.revisor.idUsuario());
        assertEquals(2, lista.size());
        assertEquals(prazoAtrasado.idDeadline(), lista.get(0).idDeadline());
        assertEquals(prazoMaisLonge.idDeadline(), lista.get(1).idDeadline());
    }
}
