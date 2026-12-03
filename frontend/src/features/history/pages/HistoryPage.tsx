import { useEffect, useMemo, useState } from 'react';
import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';
import { useApi } from '../../../shared/api/useApi';
import { extrairMensagemErro } from '../../../shared/api/http';
import { rotaEditor } from '../../../app/routes';
import { listarBranches } from '../../editor/branches.api';
import type { Branch, VersaoLivro } from '../../editor/branches.api';
import {
  buscarCommitDetalhe,
  consultarVersaoDoCommit,
  listarCommitsDaBranch,
  listarCommitsDoLivro,
} from '../../editor/commits.api';
import type { CommitDetalhe, CommitResumo } from '../../editor/commits.api';

type Props = {
  idLivro: string;
  branchInicial: string | null;
  aoNavegar: (caminho: string) => void;
};

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

function formatarData(valor: string): string {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : formatadorDataHora.format(data);
}

export function HistoryPage({ idLivro, branchInicial, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);
  const api = useApi();

  const [branches, definirBranches] = useState<Branch[]>([]);
  const [erroBranches, definirErroBranches] = useState<string | null>(null);
  const [filtroBranch, definirFiltroBranch] = useState<string>(branchInicial ?? 'TODAS');
  const [buscaTexto, definirBuscaTexto] = useState('');

  const [commits, definirCommits] = useState<CommitResumo[]>([]);
  const [carregandoCommits, definirCarregandoCommits] = useState(true);
  const [erroCommits, definirErroCommits] = useState<string | null>(null);
  const [tentativaCommits, definirTentativaCommits] = useState(0);

  const [idCommitSelecionado, definirIdCommitSelecionado] = useState<string | null>(null);
  const [carregandoVersao, definirCarregandoVersao] = useState(false);
  const [erroVersao, definirErroVersao] = useState<string | null>(null);
  const [tentativaVersao, definirTentativaVersao] = useState(0);
  const [detalheCommit, definirDetalheCommit] = useState<CommitDetalhe | null>(null);
  const [versaoCommit, definirVersaoCommit] = useState<VersaoLivro | null>(null);
  const [idCapituloAtivo, definirIdCapituloAtivo] = useState<string | null>(null);

  const branchesPorId = useMemo(() => {
    const mapa = new Map<string, Branch>();
    for (const b of branches) {
      mapa.set(b.idBranch, b);
    }
    return mapa;
  }, [branches]);

  // Carrega branches da obra para popular o filtro
  useEffect(() => {
    if (contexto.carregando || contexto.erro) return;

    const controller = new AbortController();
    definirErroBranches(null);

    listarBranches(api, idLivro, controller.signal)
      .then((lista) => {
        if (controller.signal.aborted) return;
        definirBranches(lista);
        definirFiltroBranch((atual) => {
          if (atual === 'TODAS') return 'TODAS';
          return lista.some((b) => b.idBranch === atual) ? atual : 'TODAS';
        });
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroBranches(extrairMensagemErro(falha, 'Não foi possível carregar a lista de branches.'));
      });

    return () => controller.abort();
  }, [api, idLivro, contexto.carregando, contexto.erro]);

  // Carrega commits (todos do livro ou histórico ancestral da branch selecionada)
  useEffect(() => {
    if (contexto.carregando || contexto.erro) return;

    const controller = new AbortController();
    definirCarregandoCommits(true);
    definirErroCommits(null);

    const promessa = filtroBranch === 'TODAS'
      ? listarCommitsDoLivro(api, idLivro, controller.signal)
      : listarCommitsDaBranch(api, filtroBranch, controller.signal);

    promessa
      .then((lista) => {
        if (controller.signal.aborted) return;
        definirCommits(lista);
        definirIdCommitSelecionado((atual) => {
          if (atual && lista.some((c) => c.idCommit === atual)) {
            return atual;
          }
          return lista[0]?.idCommit ?? null;
        });
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroCommits(extrairMensagemErro(falha, 'Não foi possível carregar o histórico de commits.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregandoCommits(false);
        }
      });

    return () => controller.abort();
  }, [api, idLivro, filtroBranch, tentativaCommits, contexto.carregando, contexto.erro]);

  // Carrega detalhe e snapshot completo do commit selecionado
  useEffect(() => {
    if (!idCommitSelecionado) {
      definirDetalheCommit(null);
      definirVersaoCommit(null);
      definirIdCapituloAtivo(null);
      return;
    }

    const controller = new AbortController();
    definirCarregandoVersao(true);
    definirErroVersao(null);

    Promise.all([
      buscarCommitDetalhe(api, idCommitSelecionado, controller.signal),
      consultarVersaoDoCommit(api, idCommitSelecionado, controller.signal),
    ])
      .then(([detalhe, versao]) => {
        if (controller.signal.aborted) return;
        definirDetalheCommit(detalhe);
        definirVersaoCommit(versao);
        const ordenados = [...versao.capitulos]
          .filter((c) => !c.excluido)
          .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
        definirIdCapituloAtivo(ordenados[0]?.idCapitulo ?? null);
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroVersao(extrairMensagemErro(falha, 'Não foi possível carregar o conteúdo desta versão.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregandoVersao(false);
        }
      });

    return () => controller.abort();
  }, [api, idCommitSelecionado, tentativaVersao]);

  const commitsFiltrados = useMemo(() => {
    const termo = buscaTexto.trim().toLowerCase();
    if (!termo) return commits;
    return commits.filter((commit) => {
      const autor = contexto.obterNomeUsuario(commit.idAutor).toLowerCase();
      const nomeBranch = branchesPorId.get(commit.idBranch)?.nome.toLowerCase() ?? '';
      return (
        commit.mensagem.toLowerCase().includes(termo)
        || commit.idCommit.toLowerCase().includes(termo)
        || autor.includes(termo)
        || nomeBranch.includes(termo)
      );
    });
  }, [commits, buscaTexto, contexto, branchesPorId]);

  const capitulosDaVersao = useMemo(() => {
    if (!versaoCommit) return [];
    return [...versaoCommit.capitulos]
      .filter((c) => !c.excluido)
      .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  }, [versaoCommit]);

  const capituloAtivo = useMemo(
    () => capitulosDaVersao.find((c) => c.idCapitulo === idCapituloAtivo) ?? capitulosDaVersao[0] ?? null,
    [capitulosDaVersao, idCapituloAtivo],
  );

  function nomeDaBranch(idBranch: string): string {
    const b = branchesPorId.get(idBranch);
    if (!b) return `branch ${idBranch.slice(0, 8)}`;
    return b.main ? `${b.nome} (oficial)` : b.nome;
  }

  return (
    <BookAreaLayout idLivro={idLivro} abaAtiva="history" contexto={contexto} aoNavegar={aoNavegar}>
      <header className="page-header">
        <div>
          <h1 className="page-title">Histórico de Versões</h1>
          <p className="muted-text">
            Acompanhe os commits registrados e leia o conteúdo completo de qualquer versão anterior sem alterar a obra atual.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => aoNavegar(rotaEditor(idLivro, filtroBranch === 'TODAS' ? null : filtroBranch))}
        >
          Ir para o Editor
        </button>
      </header>

      {/* Barra de filtros */}
      <section className="panel history-filters" aria-label="Filtros do histórico">
        <div className="field history-filter-branch">
          <label htmlFor="filtro-branch-historico">Filtrar por branch</label>
          <select
            id="filtro-branch-historico"
            className="select"
            value={filtroBranch}
            onChange={(e) => definirFiltroBranch(e.target.value)}
          >
            <option value="TODAS">Todas as branches da obra</option>
            {branches.map((b) => (
              <option key={b.idBranch} value={b.idBranch}>
                {b.main
                  ? `${b.nome} (oficial)`
                  : `${b.nome} — ${contexto.obterNomeUsuario(b.idAutor)}`}
              </option>
            ))}
          </select>
        </div>

        <div className="field history-filter-search">
          <label htmlFor="busca-historico">Buscar por mensagem, autor ou hash</label>
          <input
            id="busca-historico"
            className="input"
            type="search"
            placeholder="ex: capítulo 2 ou nome do autor"
            value={buscaTexto}
            onChange={(e) => definirBuscaTexto(e.target.value)}
          />
        </div>

        {(filtroBranch !== 'TODAS' || buscaTexto.trim().length > 0) && (
          <button
            type="button"
            className="btn btn-secondary btn-sm history-clear-btn"
            onClick={() => {
              definirFiltroBranch('TODAS');
              definirBuscaTexto('');
            }}
          >
            Limpar filtros
          </button>
        )}
      </section>

      {erroBranches && (
        <div className="alert alert-warning" role="alert">{erroBranches}</div>
      )}

      {/* Conteúdo principal: lista de commits + leitor de versão */}
      {carregandoCommits ? (
        <section className="panel" role="status">
          <p className="muted-text">Carregando histórico de commits…</p>
        </section>
      ) : erroCommits ? (
        <section className="panel">
          <div className="alert alert-error" role="alert">{erroCommits}</div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => definirTentativaCommits((n) => n + 1)}
          >
            Tentar novamente
          </button>
        </section>
      ) : commits.length === 0 ? (
        <section className="panel">
          <p className="muted-text">
            {filtroBranch === 'TODAS'
              ? 'Ainda não há commits registrados nesta obra.'
              : 'Esta branch ainda não possui commits registrados.'}
          </p>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => aoNavegar(rotaEditor(idLivro, filtroBranch === 'TODAS' ? null : filtroBranch))}
            >
              Abrir Editor
            </button>
          </div>
        </section>
      ) : (
        <div className="history-grid">
          {/* Coluna esquerda: lista de commits */}
          <aside className="panel history-list-panel" aria-label="Lista de commits">
            <div className="card-head">
              <h2 className="section-title">
                Commits ({commitsFiltrados.length}
                {commitsFiltrados.length !== commits.length ? ` de ${commits.length}` : ''})
              </h2>
            </div>

            {commitsFiltrados.length === 0 ? (
              <p className="muted-text">Nenhum commit encontrado para a busca informada.</p>
            ) : (
              <ul className="commit-list">
                {commitsFiltrados.map((commit) => {
                  const selecionado = commit.idCommit === idCommitSelecionado;
                  const branchInfo = branchesPorId.get(commit.idBranch);

                  return (
                    <li key={commit.idCommit}>
                      <button
                        type="button"
                        className={selecionado ? 'commit-card commit-card-active' : 'commit-card'}
                        aria-current={selecionado ? 'true' : undefined}
                        onClick={() => definirIdCommitSelecionado(commit.idCommit)}
                      >
                        <div className="commit-card-top">
                          <span className={branchInfo?.main ? 'badge badge-role-gestor' : 'badge badge-info'}>
                            {nomeDaBranch(commit.idBranch)}
                          </span>
                          <code className="commit-hash">{commit.idCommit.slice(0, 8)}</code>
                        </div>
                        <strong className="commit-card-msg">{commit.mensagem}</strong>
                        <div className="commit-card-meta">
                          <span>{contexto.obterNomeUsuario(commit.idAutor)}</span>
                          <span>{formatarData(commit.dataCriacao)}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* Coluna direita: leitor da versão selecionada */}
          <section className="panel history-viewer-panel" aria-label="Leitura da versão selecionada">
            {!idCommitSelecionado ? (
              <p className="muted-text">Selecione um commit à esquerda para consultar seu conteúdo.</p>
            ) : carregandoVersao ? (
              <p className="muted-text" role="status">Carregando conteúdo da versão selecionada…</p>
            ) : erroVersao ? (
              <div className="panel-inner-stack">
                <div className="alert alert-error" role="alert">{erroVersao}</div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => definirTentativaVersao((n) => n + 1)}
                >
                  Tentar novamente
                </button>
              </div>
            ) : detalheCommit && versaoCommit ? (
              <>
                <div className="version-header">
                  <div className="version-header-top">
                    <div className="actions-row">
                      <span className="badge badge-info">Leitura histórica</span>
                      {detalheCommit.pais.length === 2 && (
                        <span className="badge badge-success">Merge</span>
                      )}
                      <code>{detalheCommit.commit.idCommit.slice(0, 8)}</code>
                    </div>
                    <span className="muted-text">
                      {formatarData(detalheCommit.commit.dataCriacao)}
                    </span>
                  </div>

                  <h2 className="version-title">{detalheCommit.commit.mensagem}</h2>
                  <p className="muted-text">
                    Autor: <strong>{contexto.obterNomeUsuario(detalheCommit.commit.idAutor)}</strong>
                    {' · '}
                    Branch: <code>{nomeDaBranch(detalheCommit.commit.idBranch)}</code>
                    {detalheCommit.pais.length > 0 && (
                      <>
                        {' · '}
                        Pais:{' '}
                        {detalheCommit.pais.map((pai, idx) => (
                          <span key={pai.idPaternidade}>
                            {idx > 0 ? ', ' : ''}
                            <code>{pai.idCommitPai.slice(0, 8)}</code>
                          </span>
                        ))}
                      </>
                    )}
                  </p>
                </div>

                {/* Resumo do que mudou neste commit específico */}
                {detalheCommit.alteracoes.length > 0 && (
                  <div className="version-changes">
                    <strong className="version-changes-title">
                      Alterações registradas neste commit ({detalheCommit.alteracoes.length})
                    </strong>
                    <ul className="version-changes-list">
                      {detalheCommit.alteracoes.map((alt) => (
                        <li key={alt.idVersao} className="version-change-item">
                          {alt.excluido ? (
                            <>
                              <span className="badge badge-error">Excluído</span>
                              <span>Capítulo <code>{alt.idCapitulo.slice(0, 8)}</code></span>
                            </>
                          ) : (
                            <>
                              <span className="badge badge-success">#{alt.ordem}</span>
                              <span>{alt.titulo}</span>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Leitura completa dos capítulos reconstruídos nessa versão */}
                <div className="version-snapshot">
                  <h3 className="section-title">
                    Conteúdo da obra nesta versão ({capitulosDaVersao.length} capítulo(s))
                  </h3>

                  {capitulosDaVersao.length === 0 ? (
                    <p className="muted-text">
                      Nenhum capítulo ativo existia nesta versão da obra.
                    </p>
                  ) : (
                    <>
                      <div className="version-chapter-tabs" role="tablist" aria-label="Capítulos da versão">
                        {capitulosDaVersao.map((cap) => {
                          const ativo = capituloAtivo?.idCapitulo === cap.idCapitulo;
                          return (
                            <button
                              key={cap.idCapitulo}
                              type="button"
                              role="tab"
                              aria-selected={ativo}
                              className={ativo ? 'version-chapter-tab version-chapter-tab-active' : 'version-chapter-tab'}
                              onClick={() => definirIdCapituloAtivo(cap.idCapitulo)}
                            >
                              #{cap.ordem} {cap.titulo}
                            </button>
                          );
                        })}
                      </div>

                      {capituloAtivo && (
                        <article className="version-reader" role="tabpanel">
                          <h4 className="version-reader-title">
                            #{capituloAtivo.ordem} — {capituloAtivo.titulo}
                          </h4>
                          <div className="version-reader-body">
                            {capituloAtivo.conteudo && capituloAtivo.conteudo.length > 0
                              ? capituloAtivo.conteudo
                              : 'Este capítulo não possui texto nesta versão.'}
                          </div>
                        </article>
                      )}
                    </>
                  )}
                </div>
              </>
            ) : null}
          </section>
        </div>
      )}
    </BookAreaLayout>
  );
}
