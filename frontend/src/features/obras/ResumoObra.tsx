import { useEffect, useMemo, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { caminhoNovoPullRequest, caminhoPullRequest, rotaEditor, rotaHistorico } from '../../app/rotas';
import { useApi } from '../../shared/api/useApi';
import { lerCacheAba, salvarCacheAba } from '../../shared/cache/tabDataCache';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import type { CargoColab } from '../books/books.api';
import type { ContextoObra } from '../books/useBookContext';
import { listarDeadlinesPorLivro } from '../deadlines/deadlines.api';
import type { Deadline } from '../deadlines/deadlines.api';
import { consultarConteudoBranch, listarBranches } from '../editor/branches.api';
import type { Branch } from '../editor/branches.api';
import { listarCommitsDoLivro } from '../editor/commits.api';
import type { CommitResumo } from '../editor/commits.api';
import { avaliarEstadoBranchPr } from '../pull-requests/estadoBranchPr';
import { listarPullRequests } from '../pull-requests/pullRequests.api';
import type { PullRequest } from '../pull-requests/pullRequests.api';
import { FormularioObra } from './FormularioObra';
import { atualizarObra } from './obras.api';
import type { Obra } from './obras.api';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const formatadorData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

type ResumoRepositorio = {
  branches: Branch[];
  commits: CommitResumo[];
  pullRequests: PullRequest[];
  deadlines: Deadline[];
  capitulosMain: number;
  palavrasMain: number;
};

function formatarCriacao(valor?: string): string | null {
  if (!valor) return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : formatadorData.format(data);
}

function formatarMomento(valor: string): string {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : formatadorDataHora.format(data);
}

function contarPalavras(texto: string | null | undefined): number {
  if (!texto) return 0;
  const limpo = texto.trim();
  return limpo ? limpo.split(/\s+/).length : 0;
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function rotuloPapel(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'Gestor';
    case 'ESCRITOR':
      return 'Escritor';
    case 'REVISOR':
      return 'Revisor';
  }
}

function classeAvatarPapel(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'overview-avatar overview-avatar-gestor';
    case 'ESCRITOR':
      return 'overview-avatar overview-avatar-escritor';
    case 'REVISOR':
      return 'overview-avatar overview-avatar-revisor';
  }
}

function classeBadgePapel(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'badge badge-role-gestor';
    case 'ESCRITOR':
      return 'badge badge-role-escritor';
    case 'REVISOR':
      return 'badge badge-role-revisor';
  }
}

export function ResumoObra({ obra, contexto, podeGerenciar, seguirLink, aoAtualizar }: {
  obra: Obra;
  contexto: ContextoObra;
  podeGerenciar: boolean;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoAtualizar: (obra: Obra) => void;
}) {
  const { api } = useAuth();
  const clienteApi = useApi();
  const reduceMotion = useReducedMotion();
  const [editando, definirEdicao] = useState(false);
  const [idCopiado, definirIdCopiado] = useState(false);
  const [mostrarTodasBranches, definirMostrarTodasBranches] = useState(false);
  const [filtroBranchResumo, definirFiltroBranchResumo] = useState('');
  const [mostrarTodaEquipe, definirMostrarTodaEquipe] = useState(false);

  const chaveResumo = `overview:${obra.idLivro}`;
  const [pulso, definirPulso] = useState<ResumoRepositorio | null>(
    () => lerCacheAba<ResumoRepositorio>(chaveResumo) ?? null,
  );

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    void Promise.all([
      listarBranches(clienteApi, obra.idLivro, signal).catch(() => [] as Branch[]),
      listarCommitsDoLivro(clienteApi, obra.idLivro, signal).catch(() => [] as CommitResumo[]),
      listarPullRequests(api, obra.idLivro, signal).catch(() => [] as PullRequest[]),
      listarDeadlinesPorLivro(clienteApi, obra.idLivro, signal).catch(() => [] as Deadline[]),
    ]).then(async ([branches, commits, pullRequests, deadlines]) => {
      if (signal.aborted) return;

      const branchMain = branches.find((b) => b.main);
      let capitulosMain = 0;
      let palavrasMain = 0;

      if (branchMain) {
        const conteudo = await consultarConteudoBranch(clienteApi, branchMain.idBranch, signal).catch(() => null);
        if (conteudo && !signal.aborted) {
          const ativos = conteudo.capitulos.filter((c) => !c.excluido);
          capitulosMain = ativos.length;
          palavrasMain = ativos.reduce((acc, cap) => acc + contarPalavras(cap.conteudo), 0);
        }
      }

      if (signal.aborted) return;
      const dados: ResumoRepositorio = {
        branches,
        commits,
        pullRequests,
        deadlines,
        capitulosMain,
        palavrasMain,
      };
      salvarCacheAba(chaveResumo, dados);
      definirPulso(dados);
    });

    return () => controller.abort();
  }, [api, clienteApi, obra.idLivro, chaveResumo]);

  const nomeDono = contexto.obterNomeUsuario(obra.idDono);
  const dataCriacaoObra = formatarCriacao(contexto.livro?.dataCriacao);

  const resumoDerivado = useMemo(() => {
    const branches = pulso?.branches ?? [];
    const commits = pulso?.commits ?? [];
    const pullRequests = pulso?.pullRequests ?? [];
    const deadlines = pulso?.deadlines ?? [];

    const branchMain = branches.find((b) => b.main) ?? null;
    const branchesTrabalho = branches
      .filter((b) => !b.main)
      .sort((a, b) => new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime());
    const termoBranch = filtroBranchResumo.trim().toLowerCase();
    const branchesFiltradas = termoBranch
      ? branchesTrabalho.filter(
          (b) =>
            b.nome.toLowerCase().includes(termoBranch) ||
            contexto.obterNomeUsuario(b.idAutor).toLowerCase().includes(termoBranch),
        )
      : branchesTrabalho;
    const LIMITE_BRANCHES_INICIAL = 4;
    const branchesVisiveis = mostrarTodasBranches || termoBranch
      ? branchesFiltradas
      : branchesFiltradas.slice(0, LIMITE_BRANCHES_INICIAL);
    const branchesOcultas = Math.max(0, branchesFiltradas.length - branchesVisiveis.length);

    const prsAbertos = pullRequests.filter((p) => p.status === 'ABERTA');
    const prsMergeados = pullRequests.filter((p) => p.status === 'MERGEADA');
    const idUsuarioAtual = contexto.usuarioAtual?.idUsuario ?? null;
    const branchesProntasUsuario = branchesTrabalho
      .filter((b) => contexto.meuPapel === 'GESTOR' || (idUsuarioAtual !== null && b.idAutor === idUsuarioAtual))
      .map((branch) => ({ branch, situacao: avaliarEstadoBranchPr(branch, pullRequests) }))
      .filter((item): item is { branch: Branch; situacao: { tipo: 'pronta-para-pr'; hashCurto: string } } =>
        item.situacao.tipo === 'pronta-para-pr',
      );
    const prazosAbertos = deadlines
      .filter((d) => d.status !== 'CONCLUIDA')
      .sort((a, b) => new Date(a.dataLimite).getTime() - new Date(b.dataLimite).getTime());

    const ultimosCommits = [...commits]
      .sort((a, b) => new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime())
      .slice(0, 4);

    return {
      branchMain,
      branchesTrabalho,
      branchesFiltradas,
      branchesVisiveis,
      branchesOcultas,
      branchesProntasUsuario,
      totalBranches: branches.length,
      prsAbertos,
      prsMergeados,
      prazosAbertos,
      proximoPrazo: prazosAbertos[0] ?? null,
      ultimosCommits,
      totalCommits: commits.length,
      ultimoHash: ultimosCommits[0]?.idCommit.slice(0, 7) ?? null,
    };
  }, [pulso, filtroBranchResumo, mostrarTodasBranches, contexto]);

  const LIMITE_EQUIPE_INICIAL = 5;
  const equipeVisivel = mostrarTodaEquipe
    ? contexto.participantes
    : contexto.participantes.slice(0, LIMITE_EQUIPE_INICIAL);
  const equipeOculta = Math.max(0, contexto.participantes.length - equipeVisivel.length);

  function copiarIdRepositorio() {
    void navigator.clipboard?.writeText(obra.idLivro).then(() => {
      definirIdCopiado(true);
      window.setTimeout(() => definirIdCopiado(false), 1800);
    });
  }

  return (
    <div className="overview-layout">
      <header className="page-header">
        <div>
          <h1 className="page-title">{obra.nomeLivro}</h1>
          <p className="muted-text">
            Painel vivo do repositório literário: estado da <code>main</code>, branches ativas, commits recentes e radar editorial.
          </p>
        </div>

        {podeGerenciar && !editando && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => definirEdicao(true)}
          >
            Editar dados da obra
          </button>
        )}
      </header>

      {/* Pulso do repositório — 4 indicadores reais */}
      <section className="overview-pulse-grid" aria-label="Resumo do repositório">
        <div className="overview-pulse-card">
          <div className="overview-pulse-head">
            <span className="overview-pulse-label">Manuscrito (main)</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
              <path d="M8 7h7M8 11h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </div>
          <strong className="overview-pulse-value">
            {pulso ? `${pulso.capitulosMain} cap.` : '…'}
          </strong>
          <span className="overview-pulse-sub">
            {pulso ? `${pulso.palavrasMain.toLocaleString('pt-BR')} palavras oficiais` : 'Calculando texto…'}
          </span>
        </div>

        <div className="overview-pulse-card">
          <div className="overview-pulse-head">
            <span className="overview-pulse-label">Branches</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="7" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="7" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M7 8.5V15.5M7 15.5C7 12.2 10.5 11.5 14.5 9.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <strong className="overview-pulse-value">
            {pulso ? resumoDerivado.totalBranches : '…'}
          </strong>
          <span className="overview-pulse-sub">
            {pulso
              ? resumoDerivado.branchesTrabalho.length > 0
                ? `${resumoDerivado.branchesTrabalho.length} de trabalho + main`
                : 'Apenas main oficial'
              : 'Consultando branches…'}
          </span>
        </div>

        <div className="overview-pulse-card">
          <div className="overview-pulse-head">
            <span className="overview-pulse-label">Commits</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 3v5.8M12 15.2V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <strong className="overview-pulse-value">
            {pulso ? resumoDerivado.totalCommits : '…'}
          </strong>
          <span className="overview-pulse-sub">
            {pulso
              ? resumoDerivado.ultimoHash
                ? <>Último <code>{resumoDerivado.ultimoHash}</code></>
                : 'Nenhum commit ainda'
              : 'Lendo histórico…'}
          </span>
        </div>

        <div className="overview-pulse-card">
          <div className="overview-pulse-head">
            <span className="overview-pulse-label">Pull Requests</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="6.5" cy="6.5" r="2.25" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="6.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="17.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="1.8" />
              <path d="M6.5 8.75V15.25M17.5 15.25V9.5C17.5 7.7 16.1 6.5 14.25 6.5H12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <strong className="overview-pulse-value">
            {pulso ? resumoDerivado.prsAbertos.length : '…'}
          </strong>
          <span className="overview-pulse-sub">
            {pulso
              ? resumoDerivado.prsAbertos.length > 0
                ? `em revisão · ${resumoDerivado.prsMergeados.length} integrado(s)`
                : `${resumoDerivado.prsMergeados.length} integrado(s) na main`
              : 'Verificando revisões…'}
          </span>
        </div>
      </section>

      <div className="overview-grid">
        {/* Coluna principal: Sinopse + Topologia Git & Commits */}
        <div className="overview-main-col">
          <section className="panel" aria-labelledby="sinopse-obra-titulo">
            <div className="card-head">
              <h2 id="sinopse-obra-titulo" className="section-title">
                {editando ? 'Editar dados da obra' : 'Sinopse da obra'}
              </h2>
              {obra.versao !== undefined && obra.versao !== null && (
                <span className="badge badge-info">Versão {obra.versao}</span>
              )}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {podeGerenciar && editando ? (
                <motion.div
                  key="editando"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                  animate={{ opacity: 1, transform: 'translateY(0px)', transitionEnd: { transform: 'none' } }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.18, ease: EASE_OUT }}
                >
                  <FormularioObra
                    inicial={obra}
                    salvar={(dados, signal) => atualizarObra(api, obra.idLivro, dados, signal)}
                    aoCancelar={() => definirEdicao(false)}
                    aoSalvar={(salva) => {
                      aoAtualizar(salva);
                      definirEdicao(false);
                    }}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="leitura"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                  animate={{ opacity: 1, transform: 'translateY(0px)', transitionEnd: { transform: 'none' } }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.18, ease: EASE_OUT }}
                >
                  {obra.descricao?.trim() ? (
                    <p className="overview-synopsis">{obra.descricao}</p>
                  ) : (
                    <StatePanel
                      tipo="empty"
                      compacto
                      titulo="Nenhuma sinopse registrada"
                      mensagem={
                        podeGerenciar
                          ? 'Adicione uma breve descrição para situar escritores e revisores sobre a proposta deste livro.'
                          : 'O gestor desta obra ainda não adicionou uma descrição.'
                      }
                      acao={podeGerenciar ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => definirEdicao(true)}
                        >
                          Adicionar descrição
                        </button>
                      ) : undefined}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Topologia de branches + Últimos commits */}
          <section className="panel" aria-labelledby="titulo-mapa-git">
            <div className="card-head">
              <div>
                <h2 id="titulo-mapa-git" className="section-title">Branches &amp; Atividade Git</h2>
                <p className="muted-text" style={{ fontSize: '0.86rem', marginTop: '0.15rem' }}>
                  Clique em qualquer branch para abri-la diretamente no Editor.
                </p>
              </div>
              <span className="book-volume-branch">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="7" cy="6" r="2.5" stroke="currentColor" strokeWidth="2" />
                  <circle cx="7" cy="18" r="2.5" stroke="currentColor" strokeWidth="2" />
                  <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
                  <path d="M7 8.5V15.5M7 15.5C7 12.2 10.5 11.5 14.5 9.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span>{resumoDerivado.totalBranches || 1} branch(es)</span>
              </span>
            </div>

            {pulso ? (
              <div className="overview-git-sections">
                {resumoDerivado.branchesTrabalho.length > 6 && (
                  <div className="overview-branch-filter">
                    <input
                      type="search"
                      className="input overview-branch-search"
                      placeholder={`Filtrar entre ${resumoDerivado.branchesTrabalho.length} branches de trabalho…`}
                      aria-label="Filtrar branches de trabalho"
                      value={filtroBranchResumo}
                      onChange={(e) => definirFiltroBranchResumo(e.target.value)}
                    />
                  </div>
                )}

                <ul
                  className={
                    mostrarTodasBranches || filtroBranchResumo.trim().length > 0
                      ? 'overview-branch-list overview-branch-list-scrollable'
                      : 'overview-branch-list'
                  }
                  role="list"
                >
                  {resumoDerivado.branchMain && (
                    <li>
                      <a
                        href={rotaEditor(obra.idLivro, resumoDerivado.branchMain.idBranch)}
                        className="overview-branch-item is-main"
                        onClick={seguirLink}
                      >
                        <span className="overview-branch-node is-main" aria-hidden="true" />
                        <span className="overview-branch-info">
                          <code className="overview-branch-name">{resumoDerivado.branchMain.nome}</code>
                          <span className="overview-branch-author">Versão oficial protegida</span>
                        </span>
                        {resumoDerivado.branchMain.idCommitAtual && (
                          <code className="overview-commit-hash">
                            {resumoDerivado.branchMain.idCommitAtual.slice(0, 7)}
                          </code>
                        )}
                      </a>
                    </li>
                  )}

                  {resumoDerivado.branchesVisiveis.map((b) => {
                    const estadoBranch = avaliarEstadoBranchPr(b, pulso.pullRequests);
                    return (
                      <li key={b.idBranch}>
                        <a
                          href={rotaEditor(obra.idLivro, b.idBranch)}
                          className="overview-branch-item"
                          onClick={seguirLink}
                        >
                          <span className="overview-branch-node" aria-hidden="true" />
                          <span className="overview-branch-info">
                            <code className="overview-branch-name">{b.nome}</code>
                            <span className="overview-branch-author">
                              Autor: {contexto.obterNomeUsuario(b.idAutor)}
                            </span>
                          </span>
                          <span className="overview-branch-right">
                            {estadoBranch.tipo === 'pronta-para-pr' && (
                              <span className="badge badge-pr-ready">Pronta para PR</span>
                            )}
                            {estadoBranch.tipo === 'pr-aberto' && (
                              <span className="badge badge-warning">PR aberto</span>
                            )}
                            {estadoBranch.tipo === 'integrada' && (
                              <span className="badge badge-success">Integrada</span>
                            )}
                            {b.idCommitAtual ? (
                              <code className="overview-commit-hash">{b.idCommitAtual.slice(0, 7)}</code>
                            ) : (
                              <span className="overview-branch-tag">sem commits</span>
                            )}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>

                {filtroBranchResumo.trim().length > 0 && resumoDerivado.branchesFiltradas.length === 0 && (
                  <p className="muted-text" style={{ fontSize: '0.86rem' }}>
                    Nenhuma branch encontrada para "{filtroBranchResumo.trim()}".
                  </p>
                )}

                {!filtroBranchResumo.trim() && (resumoDerivado.branchesOcultas > 0 || mostrarTodasBranches) && (
                  <div className="overview-list-toggle-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => definirMostrarTodasBranches((v) => !v)}
                    >
                      {mostrarTodasBranches
                        ? 'Mostrar apenas as 4 mais recentes'
                        : `Mostrar todas as branches (+${resumoDerivado.branchesOcultas})`}
                    </button>
                  </div>
                )}

                {resumoDerivado.ultimosCommits.length > 0 && (
                  <div className="overview-commits-block">
                    <div className="overview-subhead">
                      <span>Últimos commits registrados</span>
                      <a
                        href={rotaHistorico(obra.idLivro)}
                        className="overview-inline-link"
                        onClick={seguirLink}
                      >
                        Ver linha do tempo →
                      </a>
                    </div>
                    <ol className="overview-commit-rail" role="list">
                      {resumoDerivado.ultimosCommits.map((commit) => (
                        <li key={commit.idCommit} className="overview-commit-row">
                          <span className="overview-commit-dot" aria-hidden="true" />
                          <div className="overview-commit-content">
                            <p className="overview-commit-msg">{commit.mensagem}</p>
                            <div className="overview-commit-meta">
                              <code>{commit.idCommit.slice(0, 7)}</code>
                              <span>{contexto.obterNomeUsuario(commit.idAutor)}</span>
                              <time dateTime={commit.dataCriacao}>{formatarMomento(commit.dataCriacao)}</time>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            ) : (
              <p className="muted-text" style={{ fontSize: '0.9rem' }}>
                Sincronizando branches e commits da obra…
              </p>
            )}
          </section>
        </div>

        {/* Coluna lateral: Ficha Editorial + Radar de Pendências + Equipe */}
        <aside className="overview-side-col" aria-label="Ficha do repositório e radar editorial">
          <section className="panel">
            <h2 className="section-title">Ficha do repositório</h2>
            <dl className="overview-meta-list">
              <div className="overview-meta-item">
                <dt>Gestor</dt>
                <dd>{nomeDono}</dd>
              </div>
              {dataCriacaoObra && (
                <div className="overview-meta-item">
                  <dt>Criada em</dt>
                  <dd>{dataCriacaoObra}</dd>
                </div>
              )}
              <div className="overview-meta-item">
                <dt>Branch oficial</dt>
                <dd>
                  <span className="book-volume-branch">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="7" cy="6" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <circle cx="7" cy="18" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <path d="M7 8.5V15.5M7 15.5C7 12.2 10.5 11.5 14.5 9.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <span>main</span>
                  </span>
                </dd>
              </div>
              <div className="overview-meta-item">
                <dt>ID do repositório</dt>
                <dd>
                  <button
                    type="button"
                    className="overview-copy-id"
                    onClick={copiarIdRepositorio}
                    title="Copiar identificador completo da obra"
                  >
                    <code>#{obra.idLivro.slice(0, 8)}</code>
                    <span>{idCopiado ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </dd>
              </div>
            </dl>
          </section>

          <section className="panel" aria-labelledby="titulo-radar-editorial">
            <h2 id="titulo-radar-editorial" className="section-title">Radar editorial</h2>

            {pulso && (
              resumoDerivado.prsAbertos.length > 0
              || resumoDerivado.branchesProntasUsuario.length > 0
              || resumoDerivado.proximoPrazo
            ) ? (
              <div className="overview-radar-list">
                {resumoDerivado.branchesProntasUsuario.slice(0, 2).map(({ branch, situacao }) => (
                  <a
                    key={branch.idBranch}
                    href={caminhoNovoPullRequest(obra.idLivro, branch.idBranch)}
                    className="overview-radar-item is-pr-ready"
                    onClick={seguirLink}
                  >
                    <span className="badge badge-pr-ready">Pronta para PR</span>
                    <strong className="overview-radar-title">
                      <code>{branch.nome}</code> tem commits prontos ({situacao.hashCurto})
                    </strong>
                    <span className="overview-radar-sub">
                      Clique para comparar e abrir Pull Request →
                    </span>
                  </a>
                ))}

                {resumoDerivado.prsAbertos.slice(0, 3).map((pr) => (
                  <a
                    key={pr.idPullRequest}
                    href={caminhoPullRequest(obra.idLivro, pr.idPullRequest)}
                    className="overview-radar-item"
                    onClick={seguirLink}
                  >
                    <span className="badge badge-warning">PR aberto</span>
                    <strong className="overview-radar-title">{pr.titulo}</strong>
                    <span className="overview-radar-sub">
                      por {contexto.obterNomeUsuario(pr.idSolicitante)} · {formatarMomento(pr.dataAbertura)}
                    </span>
                  </a>
                ))}

                {resumoDerivado.proximoPrazo && (
                  <div className="overview-radar-deadline">
                    <div className="overview-radar-deadline-head">
                      <span className="badge badge-info">Próxima entrega</span>
                      <time dateTime={resumoDerivado.proximoPrazo.dataLimite}>
                        {formatarMomento(resumoDerivado.proximoPrazo.dataLimite)}
                      </time>
                    </div>
                    <strong className="overview-radar-title">{resumoDerivado.proximoPrazo.titulo}</strong>
                    <span className="overview-radar-sub">
                      Responsável: {contexto.obterNomeUsuario(resumoDerivado.proximoPrazo.idUsuario)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="overview-radar-calm">
                <span className="overview-radar-calm-dot" aria-hidden="true" />
                <div>
                  <strong>Repositório em dia</strong>
                  <p className="muted-text" style={{ fontSize: '0.84rem', marginTop: '0.15rem' }}>
                    Nenhum Pull Request pendente ou prazo em aberto no momento.
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="panel" aria-labelledby="titulo-equipe-resumo">
            <div className="card-head">
              <h2 id="titulo-equipe-resumo" className="section-title">Equipe editorial</h2>
              <span className="badge badge-info">{contexto.participantes.length}</span>
            </div>

            <ul
              className={
                mostrarTodaEquipe
                  ? 'overview-team-list overview-team-list-scrollable'
                  : 'overview-team-list'
              }
              role="list"
            >
              {equipeVisivel.map((membro) => (
                <li key={membro.idUsuario} className="overview-team-row">
                  <span className={classeAvatarPapel(membro.papel)} aria-hidden="true">
                    {iniciais(membro.nomeUsuario)}
                  </span>
                  <div className="overview-team-info">
                    <span className="overview-team-name">{membro.nomeUsuario}</span>
                    <span className="overview-team-email">{membro.email}</span>
                  </div>
                  <span className={classeBadgePapel(membro.papel)}>
                    {rotuloPapel(membro.papel)}
                  </span>
                </li>
              ))}
            </ul>

            {(equipeOculta > 0 || mostrarTodaEquipe) && (
              <div className="overview-list-toggle-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => definirMostrarTodaEquipe((v) => !v)}
                >
                  {mostrarTodaEquipe
                    ? 'Mostrar menos'
                    : `Ver toda a equipe (+${equipeOculta})`}
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
