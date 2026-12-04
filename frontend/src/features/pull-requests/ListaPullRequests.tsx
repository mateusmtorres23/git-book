import { useCallback, useMemo, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { caminhoNovoPullRequest, caminhoPullRequest } from '../../app/rotas';
import { FadeSwitch, StaggerCard } from '../../shared/components/MotionBlocks';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import type { PapelObra } from '../obras/obras.api';
import { formatarDataAbertura, rotulosSituacao } from './apresentacaoPullRequest';
import { avaliarEstadoBranchPr } from './estadoBranchPr';
import { listarBranchesDaObra, listarPullRequests } from './pullRequests.api';
import type { Branch, PullRequest } from './pullRequests.api';

type Filtro = PullRequest['status'] | '';
type Navegacao = { seguirLink: MouseEventHandler<HTMLAnchorElement>; idLivro: string };
type DadosListaPrs = { propostas: PullRequest[]; branches: Branch[] };

function classeSituacaoPr(status: PullRequest['status']): string {
  switch (status) {
    case 'MERGEADA':
      return 'badge badge-success';
    case 'REJEITADA':
      return 'badge badge-error';
    case 'ABERTA':
      return 'badge badge-warning';
  }
}

function Resultados({ propostas, podeAbrir, seguirLink, idLivro }: Navegacao & {
  propostas: PullRequest[];
  podeAbrir: boolean;
}) {
  const [filtro, definirFiltro] = useState<Filtro>('');

  if (!propostas.length) {
    return (
      <StatePanel
        tipo="empty"
        titulo="Nenhum Pull Request nesta obra"
        mensagem="Quando um escritor concluir commits em uma branch de trabalho, abra um Pull Request para revisar e integrar à main."
        acao={podeAbrir ? (
          <a href={caminhoNovoPullRequest(idLivro)} className="btn btn-primary btn-sm" onClick={seguirLink}>
            + Abrir Pull Request
          </a>
        ) : undefined}
      />
    );
  }

  const visiveis = filtro ? propostas.filter((proposta) => proposta.status === filtro) : propostas;
  const contadores = {
    ABERTA: propostas.filter((p) => p.status === 'ABERTA').length,
    MERGEADA: propostas.filter((p) => p.status === 'MERGEADA').length,
    REJEITADA: propostas.filter((p) => p.status === 'REJEITADA').length,
  };

  return (
    <>
      <section className="panel deadlines-filters" aria-label="Filtrar pull requests por situação">
        <div className="filter-pills">
          <button
            type="button"
            className={filtro === '' ? 'filter-pill filter-pill-active' : 'filter-pill'}
            aria-pressed={filtro === ''}
            onClick={() => definirFiltro('')}
          >
            Todos <span className="filter-pill-count">{propostas.length}</span>
          </button>
          {(Object.entries(rotulosSituacao) as [PullRequest['status'], string][]).map(([status, rotulo]) => (
            <button
              key={status}
              type="button"
              className={filtro === status ? 'filter-pill filter-pill-active' : 'filter-pill'}
              aria-pressed={filtro === status}
              onClick={() => definirFiltro(status)}
            >
              {rotulo} <span className="filter-pill-count">{contadores[status]}</span>
            </button>
          ))}
        </div>
      </section>

      <FadeSwitch chave={visiveis.length ? `prs-${filtro || 'all'}` : `empty-${filtro}`}>
        {!visiveis.length ? (
          <StatePanel
            tipo="empty"
            titulo="Nenhum Pull Request nesta situação"
            mensagem="Altere o filtro acima para visualizar outras propostas desta obra."
            acao={(
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => definirFiltro('')}>
                Mostrar todos
              </button>
            )}
          />
        ) : (
          <ul className="pr-list-stack" role="list">
            {visiveis.map((proposta, indice) => (
              <StaggerCard indice={indice} className="pr-row-card" key={proposta.idPullRequest}>
                <div className="pr-row-main">
                  <h2 className="pr-row-title">
                    <a href={caminhoPullRequest(idLivro, proposta.idPullRequest)} onClick={seguirLink}>
                      {proposta.titulo}
                    </a>
                  </h2>
                  <div className="actions-row">
                    <span className={classeSituacaoPr(proposta.status)}>
                      <span className="inline-icon-label">
                        {proposta.status === 'MERGEADA' ? (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="6.5" cy="6.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <circle cx="6.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <circle cx="17.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <path d="M6.5 8.75V15.25M6.5 8.75C6.5 13.5 11.5 15.2 15.25 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="6.5" cy="6.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <circle cx="6.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <circle cx="17.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="2" />
                            <path d="M6.5 8.75V15.25M17.5 15.25V9.5C17.5 7.7 16.1 6.5 14.25 6.5H12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        )}
                        <span>{rotulosSituacao[proposta.status]}</span>
                      </span>
                    </span>
                    <span className="muted-text">
                      Aberto em <time dateTime={proposta.dataAbertura}>{formatarDataAbertura(proposta.dataAbertura)}</time>
                    </span>
                  </div>
                </div>
                <a
                  href={caminhoPullRequest(idLivro, proposta.idPullRequest)}
                  className="btn btn-secondary btn-sm"
                  onClick={seguirLink}
                >
                  Abrir revisão
                </a>
              </StaggerCard>
            ))}
          </ul>
        )}
      </FadeSwitch>
    </>
  );
}

export function ListaPullRequests({
  idLivro,
  idUsuario,
  papel,
  podeAbrir,
  seguirLink,
}: Navegacao & {
  idUsuario: string;
  papel: PapelObra;
  podeAbrir: boolean;
}) {
  const { api } = useAuth();
  const carregar = useCallback(async (signal: AbortSignal): Promise<DadosListaPrs> => {
    const [propostas, branches] = await Promise.all([
      listarPullRequests(api, idLivro, signal),
      listarBranchesDaObra(api, idLivro, signal).catch(() => [] as Branch[]),
    ]);
    return { propostas, branches };
  }, [api, idLivro]);

  const { estado, repetir } = useConsulta(
    carregar,
    'Não foi possível carregar os pull requests.',
    `prs-e-branches:${idLivro}`,
  );

  const branchesProntas = useMemo(() => {
    if (!podeAbrir || estado.tipo !== 'pronto') return [];
    const { propostas, branches } = estado.dados;
    return branches
      .filter((b) => !b.main && (papel === 'GESTOR' || b.idAutor === idUsuario))
      .map((branch) => ({ branch, situacao: avaliarEstadoBranchPr(branch, propostas) }))
      .filter((item): item is { branch: Branch; situacao: { tipo: 'pronta-para-pr'; hashCurto: string } } =>
        item.situacao.tipo === 'pronta-para-pr',
      );
  }, [podeAbrir, estado, papel, idUsuario]);

  return (
    <div className="pr-page-layout">
      <header className="page-header">
        <div>
          <h1 className="page-title">Pull Requests</h1>
          <p className="muted-text">
            Revise alterações capítulo a capítulo, registre sugestões e decida o que entra na <code>main</code>.
          </p>
        </div>
        {podeAbrir && (
          <a className="btn btn-primary btn-sm" href={caminhoNovoPullRequest(idLivro)} onClick={seguirLink}>
            + Abrir Pull Request
          </a>
        )}
      </header>

      {branchesProntas.length > 0 && (
        <section className="pr-ready-banner" aria-label="Branches prontas para Pull Request">
          {branchesProntas.slice(0, 3).map(({ branch, situacao }) => (
            <div key={branch.idBranch} className="pr-ready-row">
              <div className="editor-main-callout-body">
                <span className="editor-main-callout-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                    <circle cx="7" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.9" />
                    <circle cx="7" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.9" />
                    <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.9" />
                    <path d="M7 8.5V15.5M7 15.5C7 12.2 10.5 11.5 14.5 9.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </svg>
                </span>
                <p className="editor-main-callout-text">
                  <strong><code>{branch.nome}</code></strong> possui commits prontos (<code>{situacao.hashCurto}</code>) aguardando abertura de Pull Request.
                </p>
              </div>
              <a
                href={caminhoNovoPullRequest(idLivro, branch.idBranch)}
                className="btn btn-primary btn-sm"
                onClick={seguirLink}
              >
                Comparar e abrir PR →
              </a>
            </div>
          ))}
          {branchesProntas.length > 3 && (
            <p className="pr-ready-more">
              +{branchesProntas.length - 3} outra(s) branch(es) pronta(s) disponíveis no formulário de abertura.
            </p>
          )}
        </section>
      )}

      <FadeSwitch chave={estado.tipo} className="obra-conteudo">
        {estado.tipo === 'carregando' && (
          <StatePanel tipo="loading" mensagem="Carregando pull requests da obra…" />
        )}

        {estado.tipo === 'erro' && (
          <StatePanel
            tipo="error"
            titulo="Não foi possível carregar os Pull Requests"
            mensagem={estado.mensagem}
            acao={(
              <button type="button" className="btn btn-primary btn-sm" onClick={repetir}>
                Tentar novamente
              </button>
            )}
          />
        )}

        {estado.tipo === 'pronto' && (
          <Resultados
            propostas={estado.dados.propostas}
            podeAbrir={podeAbrir}
            seguirLink={seguirLink}
            idLivro={idLivro}
          />
        )}
      </FadeSwitch>
    </div>
  );
}
