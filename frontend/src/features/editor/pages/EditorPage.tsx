import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';
import { useApi } from '../../../shared/api/useApi';
import { ErroApi, extrairMensagemErro } from '../../../shared/api/http';
import { caminhoNovoPullRequest, rotaHistorico } from '../../../app/rotas';
import {
  consultarConteudoBranch,
  criarBranch,
  listarBranches,
  listarPullRequestsDaBranch,
} from '../branches.api';
import type { Branch, PullRequestResumo } from '../branches.api';
import { criarCommit } from '../commits.api';
import { NewBranchModal } from '../components/NewBranchModal';
import {
  calcularAlteracoes,
  contarPalavrasECaracteres,
  inicializarRascunho,
  moverCapitulo,
  proximaOrdemDisponivel,
  restaurarCapituloExcluido,
} from '../editor.model';
import type { CapituloBase, CapituloRascunho } from '../editor.model';

type Props = {
  idLivro: string;
  branchInicial: string | null;
  aoNavegar: (caminho: string) => void;
};

export function EditorPage({ idLivro, branchInicial, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);
  const api = useApi();

  const [branches, definirBranches] = useState<Branch[]>([]);
  const [carregandoBranches, definirCarregandoBranches] = useState(true);
  const [erroBranches, definirErroBranches] = useState<string | null>(null);
  const [tentativaBranches, definirTentativaBranches] = useState(0);

  const [idBranchAtiva, definirIdBranchAtiva] = useState<string | null>(null);
  const [modalBranchAberto, definirModalBranchAberto] = useState(false);

  const [carregandoConteudo, definirCarregandoConteudo] = useState(false);
  const [erroConteudo, definirErroConteudo] = useState<string | null>(null);
  const [versaoCargaConteudo, definirVersaoCargaConteudo] = useState(0);

  const [idCommitBase, definirIdCommitBase] = useState<string | null>(null);
  const [capitulosBase, definirCapitulosBase] = useState<CapituloBase[]>([]);
  const [rascunho, definirRascunho] = useState<CapituloRascunho[]>([]);
  const [chaveSelecionada, definirChaveSelecionada] = useState<string | null>(null);
  const [prsAbertosBranch, definirPrsAbertosBranch] = useState<PullRequestResumo[]>([]);

  const [mensagemCommit, definirMensagemCommit] = useState('');
  const [salvandoCommit, definirSalvandoCommit] = useState(false);
  const [erroCommit, definirErroCommit] = useState<string | null>(null);
  const [conflitoCommit, definirConflitoCommit] = useState<string | null>(null);
  const [sucessoCommit, definirSucessoCommit] = useState<string | null>(null);

  const contadorLocalRef = useRef(0);

  const branchAtiva = useMemo(
    () => branches.find((b) => b.idBranch === idBranchAtiva) ?? null,
    [branches, idBranchAtiva],
  );

  const podeCriarBranch = contexto.meuPapel === 'GESTOR' || contexto.meuPapel === 'ESCRITOR';

  const podeEditar = useMemo(() => {
    if (!branchAtiva || branchAtiva.main) return false;
    if (contexto.meuPapel === 'GESTOR') return true;
    if (contexto.meuPapel === 'ESCRITOR' && contexto.usuarioAtual) {
      return branchAtiva.idAutor === contexto.usuarioAtual.idUsuario;
    }
    return false;
  }, [branchAtiva, contexto.meuPapel, contexto.usuarioAtual]);

  const resumo = useMemo(
    () => calcularAlteracoes(capitulosBase, rascunho),
    [capitulosBase, rascunho],
  );

  const temAlteracoesNaoSalvas = resumo.alteracoes.length > 0;

  const capituloSelecionado = useMemo(
    () => rascunho.find((c) => c.chaveLocal === chaveSelecionada) ?? null,
    [rascunho, chaveSelecionada],
  );

  // Carrega a lista de branches da obra
  useEffect(() => {
    if (contexto.carregando || contexto.erro) return;

    const controller = new AbortController();
    definirCarregandoBranches(true);
    definirErroBranches(null);

    listarBranches(api, idLivro, controller.signal)
      .then((lista) => {
        if (controller.signal.aborted) return;
        definirBranches(lista);

        definirIdBranchAtiva((atual) => {
          if (atual && lista.some((b) => b.idBranch === atual)) {
            return atual;
          }
          if (branchInicial && lista.some((b) => b.idBranch === branchInicial)) {
            return branchInicial;
          }
          if (contexto.usuarioAtual && contexto.meuPapel === 'ESCRITOR') {
            const propria = lista.find(
              (b) => !b.main && b.idAutor === contexto.usuarioAtual?.idUsuario,
            );
            if (propria) return propria.idBranch;
          }
          return lista[0]?.idBranch ?? null;
        });
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroBranches(extrairMensagemErro(falha, 'Não foi possível carregar as branches da obra.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregandoBranches(false);
        }
      });

    return () => controller.abort();
  }, [
    api,
    idLivro,
    branchInicial,
    tentativaBranches,
    contexto.carregando,
    contexto.erro,
    contexto.meuPapel,
    contexto.usuarioAtual,
  ]);

  // Carrega conteúdo da branch ativa (e PRs abertos se for branch de trabalho)
  useEffect(() => {
    if (!idBranchAtiva) return;

    const controller = new AbortController();
    const branch = branches.find((b) => b.idBranch === idBranchAtiva);

    definirCarregandoConteudo(true);
    definirErroConteudo(null);
    definirConflitoCommit(null);
    definirErroCommit(null);

    const promessaPrs = branch && !branch.main
      ? listarPullRequestsDaBranch(api, idBranchAtiva, 'ABERTA', controller.signal).catch(() => [])
      : Promise.resolve<PullRequestResumo[]>([]);

    Promise.all([
      consultarConteudoBranch(api, idBranchAtiva, controller.signal),
      promessaPrs,
    ])
      .then(([versao, prsAbertos]) => {
        if (controller.signal.aborted) return;
        const inicial = inicializarRascunho(versao);
        definirIdCommitBase(versao.idCommit);
        definirCapitulosBase(inicial.base);
        definirRascunho(inicial.rascunho);
        definirPrsAbertosBranch(prsAbertos);
        definirChaveSelecionada((anterior) => {
          if (anterior && inicial.rascunho.some((c) => c.chaveLocal === anterior)) {
            return anterior;
          }
          return inicial.rascunho[0]?.chaveLocal ?? null;
        });
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroConteudo(extrairMensagemErro(falha, 'Não foi possível carregar o conteúdo da branch.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregandoConteudo(false);
        }
      });

    return () => controller.abort();
  }, [api, idBranchAtiva, versaoCargaConteudo]);

  // Aviso nativo do navegador ao tentar fechar/recarregar aba com rascunho não salvo
  useEffect(() => {
    if (!temAlteracoesNaoSalvas) return;

    function avisarAntesDeFechar(evento: BeforeUnloadEvent) {
      evento.preventDefault();
    }

    window.addEventListener('beforeunload', avisarAntesDeFechar);
    return () => window.removeEventListener('beforeunload', avisarAntesDeFechar);
  }, [temAlteracoesNaoSalvas]);

  const confirmarDescarteSeNecessario = useCallback((): boolean => {
    if (!temAlteracoesNaoSalvas) return true;
    return window.confirm(
      'Existem alterações não salvas em commit. Se continuar, seu rascunho local será descartado. Deseja continuar?',
    );
  }, [temAlteracoesNaoSalvas]);

  function trocarBranch(novoIdBranch: string) {
    if (novoIdBranch === idBranchAtiva) return;
    if (!confirmarDescarteSeNecessario()) return;

    definirMensagemCommit('');
    definirSucessoCommit(null);
    definirIdBranchAtiva(novoIdBranch);
  }

  async function criarNovaBranch(nome: string) {
    const criada = await criarBranch(api, idLivro, { nome });
    const atualizadas = await listarBranches(api, idLivro);
    definirBranches(atualizadas);
    definirMensagemCommit('');
    definirSucessoCommit(`Branch "${criada.nome}" criada com sucesso.`);
    definirIdBranchAtiva(criada.idBranch);
  }

  function adicionarCapitulo() {
    if (!podeEditar) return;
    const ordem = proximaOrdemDisponivel(rascunho);
    contadorLocalRef.current += 1;
    const chaveLocal = `novo-${contadorLocalRef.current}`;
    const novo: CapituloRascunho = {
      chaveLocal,
      idCapitulo: null,
      titulo: `Capítulo ${ordem}`,
      ordem,
      conteudo: '',
    };
    definirRascunho((atual) => [...atual, novo]);
    definirChaveSelecionada(chaveLocal);
    definirSucessoCommit(null);
  }

  function atualizarTitulo(chaveLocal: string, titulo: string) {
    if (!podeEditar) return;
    definirRascunho((atual) => atual.map((c) => (c.chaveLocal === chaveLocal ? { ...c, titulo } : c)));
    definirSucessoCommit(null);
  }

  function atualizarConteudo(chaveLocal: string, conteudo: string) {
    if (!podeEditar) return;
    definirRascunho((atual) => atual.map((c) => (c.chaveLocal === chaveLocal ? { ...c, conteudo } : c)));
    definirSucessoCommit(null);
  }

  function reordenar(chaveLocal: string, direcao: 'subir' | 'descer') {
    if (!podeEditar) return;
    definirRascunho((atual) => moverCapitulo(atual, chaveLocal, direcao));
    definirSucessoCommit(null);
  }

  function excluirCapitulo(capitulo: CapituloRascunho) {
    if (!podeEditar) return;
    const confirmou = window.confirm(
      `Remover o capítulo "${capitulo.titulo.trim() || 'Sem título'}" deste rascunho? A exclusão só entra no histórico quando você salvar o commit.`,
    );
    if (!confirmou) return;

    definirRascunho((atual) => {
      const filtrados = atual.filter((c) => c.chaveLocal !== capitulo.chaveLocal);
      if (chaveSelecionada === capitulo.chaveLocal) {
        definirChaveSelecionada(filtrados[0]?.chaveLocal ?? null);
      }
      return filtrados;
    });
    definirSucessoCommit(null);
  }

  function restaurarExcluido(capitulo: CapituloBase) {
    if (!podeEditar) return;
    definirRascunho((atual) => restaurarCapituloExcluido(atual, capitulo));
    definirChaveSelecionada(capitulo.idCapitulo);
    definirSucessoCommit(null);
  }

  function descartarRascunho() {
    if (!temAlteracoesNaoSalvas && !conflitoCommit) return;
    if (!window.confirm('Descartar todas as alterações locais e voltar para o último commit salvo?')) {
      return;
    }

    definirRascunho(
      capitulosBase.map((c) => ({
        chaveLocal: c.idCapitulo,
        idCapitulo: c.idCapitulo,
        titulo: c.titulo,
        ordem: c.ordem,
        conteudo: c.conteudo,
      })),
    );
    definirChaveSelecionada(capitulosBase[0]?.idCapitulo ?? null);
    definirMensagemCommit('');
    definirErroCommit(null);
    definirConflitoCommit(null);
    definirSucessoCommit(null);
  }

  function recarregarBaseAposConflito() {
    if (!window.confirm(
      'Recarregar a base atualizada da branch descartará o rascunho atual na tela. Se quiser aproveitar algum trecho, copie antes. Deseja recarregar agora?',
    )) {
      return;
    }
    definirMensagemCommit('');
    definirConflitoCommit(null);
    definirErroCommit(null);
    definirVersaoCargaConteudo((v) => v + 1);
    definirTentativaBranches((t) => t + 1);
  }

  async function salvarCommit(evento: FormEvent) {
    evento.preventDefault();
    if (!branchAtiva || !podeEditar || salvandoCommit) return;

    definirErroCommit(null);
    definirSucessoCommit(null);

    if (resumo.alteracoes.length === 0) {
      definirErroCommit('Não há alterações para registrar em um commit.');
      return;
    }

    if (resumo.errosValidacao.length > 0) {
      definirErroCommit(resumo.errosValidacao[0]);
      return;
    }

    const mensagemLimpa = mensagemCommit.trim();
    if (!mensagemLimpa) {
      definirErroCommit('Informe uma mensagem descrevendo as alterações do commit.');
      return;
    }

    definirSalvandoCommit(true);
    try {
      const detalhe = await criarCommit(api, branchAtiva.idBranch, {
        mensagem: mensagemLimpa,
        idCommitBase,
        alteracoes: resumo.alteracoes,
      });

      definirMensagemCommit('');
      definirConflitoCommit(null);
      definirSucessoCommit(
        `Commit ${detalhe.commit.idCommit.slice(0, 8)} registrado com sucesso na branch "${branchAtiva.nome}".`,
      );

      // Atualiza branches (ponta da branch avançou) e recarrega o snapshot confirmado
      const atualizadas = await listarBranches(api, idLivro).catch(() => null);
      if (atualizadas) {
        definirBranches(atualizadas);
      }
      definirVersaoCargaConteudo((v) => v + 1);
    } catch (falha: unknown) {
      if (falha instanceof ErroApi && falha.status === 409) {
        definirConflitoCommit(
          `${falha.message} Seu rascunho foi preservado na tela para revisão antes de recarregar a base.`,
        );
      } else {
        definirErroCommit(extrairMensagemErro(falha, 'Não foi possível salvar o commit.'));
      }
    } finally {
      definirSalvandoCommit(false);
    }
  }

  function irParaPullRequest() {
    if (!branchAtiva || branchAtiva.main) return;
    if (temAlteracoesNaoSalvas) {
      const continuar = window.confirm(
        'Você possui alterações não commitadas. Um Pull Request inclui apenas alterações salvas em commits. Deseja continuar para abrir o Pull Request mesmo assim?',
      );
      if (!continuar) return;
    }
    aoNavegar(caminhoNovoPullRequest(idLivro, branchAtiva.idBranch));
  }

  const contagemTexto = contarPalavrasECaracteres(capituloSelecionado?.conteudo ?? '');

  return (
    <BookAreaLayout
      idLivro={idLivro}
      abaAtiva="editor"
      contexto={contexto}
      aoNavegar={aoNavegar}
      antesDeSair={confirmarDescarteSeNecessario}
    >
      {/* Barra superior de Branches e ações principais */}
      <section className="panel editor-toolbar" aria-label="Controle de branches">
        <div className="editor-toolbar-left">
          <div className="branch-selector-group">
            <label htmlFor="seletor-branch" className="branch-label">Branch</label>
            <select
              id="seletor-branch"
              className="select branch-select"
              value={idBranchAtiva ?? ''}
              onChange={(e) => trocarBranch(e.target.value)}
              disabled={carregandoBranches || branches.length === 0}
            >
              {branches.map((b) => (
                <option key={b.idBranch} value={b.idBranch}>
                  {b.main
                    ? `${b.nome} (oficial)`
                    : `${b.nome} — ${contexto.obterNomeUsuario(b.idAutor)}`}
                </option>
              ))}
            </select>
          </div>

          {branchAtiva?.main && (
            <span className="badge badge-info">Somente leitura (main)</span>
          )}
          {branchAtiva && !branchAtiva.main && !podeEditar && (
            <span className="badge badge-warning">Somente leitura</span>
          )}
          {podeEditar && temAlteracoesNaoSalvas && (
            <span className="badge badge-warning">
              {resumo.alteracoes.length} alteração(ões) não salva(s)
            </span>
          )}
          {podeEditar && !temAlteracoesNaoSalvas && !carregandoConteudo && (
            <span className="badge badge-success">Sem alterações pendentes</span>
          )}
          {prsAbertosBranch.length > 0 && (
            <span className="badge badge-info">
              {prsAbertosBranch.length} PR(s) aberto(s)
            </span>
          )}
        </div>

        <div className="actions-row">
          {podeCriarBranch && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (confirmarDescarteSeNecessario()) {
                  definirModalBranchAberto(true);
                }
              }}
            >
              + Nova branch
            </button>
          )}
          {branchAtiva && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (confirmarDescarteSeNecessario()) {
                  aoNavegar(rotaHistorico(idLivro, branchAtiva.idBranch));
                }
              }}
            >
              Ver histórico
            </button>
          )}
          {branchAtiva && !branchAtiva.main && podeEditar && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={irParaPullRequest}
              disabled={!branchAtiva.idCommitAtual}
              title={
                branchAtiva.idCommitAtual
                  ? 'Encaminhar esta branch para abertura de Pull Request'
                  : 'Salve ao menos um commit nesta branch antes de abrir um Pull Request'
              }
            >
              Abrir Pull Request
            </button>
          )}
        </div>
      </section>

      {/* Alertas contextuais de permissão, conflito e feedback */}
      {erroBranches && (
        <div className="panel">
          <div className="alert alert-error" role="alert">{erroBranches}</div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => definirTentativaBranches((n) => n + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {branchAtiva?.main && (
        <div className="alert alert-info editor-banner" role="status">
          <span>
            A branch <code>main</code> representa a versão oficial da obra e só é atualizada pela aprovação de um Pull Request.
            {podeCriarBranch
              ? ' Selecione uma branch de trabalho ou crie uma nova para editar capítulos.'
              : ' Você está visualizando a versão oficial em modo leitura.'}
          </span>
          {podeCriarBranch && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => definirModalBranchAberto(true)}
            >
              Criar branch de trabalho
            </button>
          )}
        </div>
      )}

      {branchAtiva && !branchAtiva.main && !podeEditar && (
        <div className="alert alert-warning" role="status">
          {contexto.meuPapel === 'REVISOR'
            ? 'Como revisor, você pode consultar o conteúdo desta branch em modo leitura, mas não pode registrar commits.'
            : `Esta branch pertence a ${contexto.obterNomeUsuario(branchAtiva.idAutor)}. Você só pode registrar commits na sua própria branch de trabalho.`}
        </div>
      )}

      {conflitoCommit && (
        <div className="alert alert-error editor-banner" role="alert">
          <div>
            <strong>Conflito de versão detectado:</strong> {conflitoCommit}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={recarregarBaseAposConflito}
          >
            Recarregar base atualizada
          </button>
        </div>
      )}

      {sucessoCommit && (
        <div className="alert alert-success" role="status">{sucessoCommit}</div>
      )}

      {/* Área principal do Editor */}
      {carregandoBranches || carregandoConteudo ? (
        <section className="panel" role="status">
          <p className="muted-text">Carregando capítulos da branch…</p>
        </section>
      ) : erroConteudo ? (
        <section className="panel">
          <div className="alert alert-error" role="alert">{erroConteudo}</div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => definirVersaoCargaConteudo((v) => v + 1)}
          >
            Tentar novamente
          </button>
        </section>
      ) : (
        <div className="editor-grid">
          {/* Coluna 1: Lista e ordenação de capítulos */}
          <aside className="panel editor-sidebar" aria-label="Capítulos da branch">
            <div className="card-head">
              <h2 className="section-title">Capítulos ({rascunho.length})</h2>
              {podeEditar && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={adicionarCapitulo}
                >
                  + Capítulo
                </button>
              )}
            </div>

            {rascunho.length === 0 ? (
              <p className="muted-text">
                {podeEditar
                  ? 'Nenhum capítulo nesta branch ainda. Clique em "+ Capítulo" para começar.'
                  : 'Nenhum capítulo registrado nesta versão.'}
              </p>
            ) : (
              <ul className="chapter-list">
                {rascunho.map((cap, indice) => {
                  const ativo = cap.chaveLocal === chaveSelecionada;
                  const ehNovo = cap.idCapitulo === null;
                  const foiEditado = !ehNovo && resumo.idsAlterados.has(cap.chaveLocal);

                  return (
                    <li
                      key={cap.chaveLocal}
                      className={ativo ? 'chapter-item chapter-item-active' : 'chapter-item'}
                    >
                      <button
                        type="button"
                        className="chapter-select-btn"
                        aria-current={ativo ? 'true' : undefined}
                        onClick={() => definirChaveSelecionada(cap.chaveLocal)}
                      >
                        <span className="chapter-order">#{cap.ordem}</span>
                        <span className="chapter-name">
                          {cap.titulo.trim() || 'Sem título'}
                        </span>
                        {ehNovo && <span className="badge badge-success">Novo</span>}
                        {foiEditado && <span className="badge badge-warning">Editado</span>}
                      </button>

                      {podeEditar && (
                        <div className="chapter-item-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Mover capítulo ${cap.titulo || cap.ordem} para cima`}
                            disabled={indice === 0}
                            onClick={() => reordenar(cap.chaveLocal, 'subir')}
                            title="Mover para cima"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Mover capítulo ${cap.titulo || cap.ordem} para baixo`}
                            disabled={indice === rascunho.length - 1}
                            onClick={() => reordenar(cap.chaveLocal, 'descer')}
                            title="Mover para baixo"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            aria-label={`Excluir capítulo ${cap.titulo || cap.ordem}`}
                            onClick={() => excluirCapitulo(cap)}
                            title="Excluir capítulo"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {podeEditar && resumo.excluidos.length > 0 && (
              <div className="removed-chapters">
                <h3 className="removed-title">Removidos neste rascunho ({resumo.excluidos.length})</h3>
                <ul className="removed-list">
                  {resumo.excluidos.map((cap) => (
                    <li key={cap.idCapitulo} className="removed-item">
                      <span>{cap.titulo}</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => restaurarExcluido(cap)}
                      >
                        Desfazer
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          {/* Coluna 2: Área de escrita */}
          <section className="panel editor-main" aria-label="Conteúdo do capítulo">
            {capituloSelecionado ? (
              <>
                <div className="field">
                  <label htmlFor="editor-titulo-capitulo">Título do capítulo</label>
                  <input
                    id="editor-titulo-capitulo"
                    className="input editor-title-input"
                    type="text"
                    maxLength={150}
                    value={capituloSelecionado.titulo}
                    onChange={(e) => atualizarTitulo(capituloSelecionado.chaveLocal, e.target.value)}
                    readOnly={!podeEditar}
                    placeholder="Digite o título do capítulo"
                  />
                </div>

                <div className="field editor-content-field">
                  <label htmlFor="editor-texto-capitulo">Conteúdo</label>
                  <textarea
                    id="editor-texto-capitulo"
                    className="textarea editor-textarea"
                    rows={16}
                    value={capituloSelecionado.conteudo}
                    onChange={(e) => atualizarConteudo(capituloSelecionado.chaveLocal, e.target.value)}
                    readOnly={!podeEditar}
                    placeholder={
                      podeEditar
                        ? 'Escreva o conteúdo do capítulo aqui…'
                        : 'Capítulo sem texto.'
                    }
                  />
                </div>

                <div className="editor-footer">
                  <span className="muted-text">
                    Posição #{capituloSelecionado.ordem}
                  </span>
                  <span className="muted-text">
                    {contagemTexto.palavras} palavra(s) · {contagemTexto.caracteres} caractere(s)
                  </span>
                </div>
              </>
            ) : (
              <div className="empty-editor">
                <p className="muted-text">
                  Selecione um capítulo à esquerda ou crie um novo capítulo para começar a escrever.
                </p>
              </div>
            )}
          </section>

          {/* Coluna 3: Painel de Commit */}
          <aside className="panel editor-commit-panel" aria-label="Registrar commit">
            <h2 className="section-title">Registrar Commit</h2>

            <dl className="commit-meta">
              <div>
                <dt>Branch</dt>
                <dd><code>{branchAtiva?.nome ?? '—'}</code></dd>
              </div>
              <div>
                <dt>Base atual</dt>
                <dd>
                  <code>{idCommitBase ? idCommitBase.slice(0, 8) : 'sem commits'}</code>
                </dd>
              </div>
            </dl>

            <div className="commit-summary">
              <strong>Alterações no rascunho:</strong>
              {resumo.alteracoes.length === 0 ? (
                <p className="muted-text">Nenhuma alteração pendente.</p>
              ) : (
                <ul className="commit-summary-list">
                  {resumo.criados > 0 && <li>{resumo.criados} capítulo(s) incluído(s)</li>}
                  {resumo.editados > 0 && <li>{resumo.editados} capítulo(s) editado(s) ou reordenado(s)</li>}
                  {resumo.excluidos.length > 0 && <li>{resumo.excluidos.length} capítulo(s) excluído(s)</li>}
                </ul>
              )}
            </div>

            {podeEditar ? (
              <form className="commit-form" onSubmit={(e) => void salvarCommit(e)} noValidate>
                <div className="field">
                  <label htmlFor="commit-mensagem">Mensagem do commit</label>
                  <textarea
                    id="commit-mensagem"
                    className="textarea"
                    rows={3}
                    maxLength={255}
                    placeholder="ex: feat: revisa capítulo 2 e ajusta ordem"
                    value={mensagemCommit}
                    onChange={(e) => definirMensagemCommit(e.target.value)}
                    disabled={salvandoCommit}
                    required
                  />
                </div>

                {resumo.errosValidacao.length > 0 && (
                  <div className="alert alert-warning" role="alert">
                    {resumo.errosValidacao[0]}
                  </div>
                )}

                {erroCommit && (
                  <div className="alert alert-error" role="alert">
                    {erroCommit}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    salvandoCommit
                    || !temAlteracoesNaoSalvas
                    || resumo.errosValidacao.length > 0
                  }
                >
                  {salvandoCommit ? 'Salvando commit…' : 'Salvar commit'}
                </button>

                {(temAlteracoesNaoSalvas || conflitoCommit) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={descartarRascunho}
                    disabled={salvandoCommit}
                  >
                    Descartar rascunho
                  </button>
                )}
              </form>
            ) : (
              <p className="muted-text">
                O registro de commit só fica disponível em branches de trabalho autorizadas.
              </p>
            )}
          </aside>
        </div>
      )}

      <NewBranchModal
        aberto={modalBranchAberto}
        aoFechar={() => definirModalBranchAberto(false)}
        aoCriar={criarNovaBranch}
      />
    </BookAreaLayout>
  );
}
