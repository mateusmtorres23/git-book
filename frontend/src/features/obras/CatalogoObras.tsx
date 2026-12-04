import { useEffect, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { caminhoNovaObra, caminhoObra } from '../../app/rotas';
import { FadeSwitch, StaggerCard } from '../../shared/components/MotionBlocks';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth, useCacheAbas } from '../auth/AuthProvider';
import { lerIdUsuario } from '../auth/usuarioSessao';
import { avaliarEstadoBranchPr } from '../pull-requests/estadoBranchPr';
import { listarBranchesDaObra, listarPullRequests } from '../pull-requests/pullRequests.api';
import type { Branch, PullRequest } from '../pull-requests/pullRequests.api';
import { filtrarObras } from './filtrarObras';
import { listarObras } from './obras.api';
import type { Obra } from './obras.api';

type AbrirObra = { aoAbrirObra: MouseEventHandler<HTMLAnchorElement> };
type Catalogo =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; obras: Obra[] }
  | { tipo: 'erro'; mensagem: string };

type SinalObra = {
  branchesProntas: number;
  prsAbertos: number;
};

const CHAVE_CACHE_OBRAS = 'obras:catalogo';
const CHAVE_CACHE_SINAIS = 'obras:sinais';

function ListaObras({
  obras,
  sinais,
  aoAbrirObra,
}: AbrirObra & { obras: Obra[]; sinais: Record<string, SinalObra> }) {
  const [busca, definirBusca] = useState('');

  if (!obras.length) {
    return (
      <StatePanel
        tipo="empty"
        titulo="Sua estante ainda está vazia"
        mensagem="Crie sua primeira obra para organizar capítulos em branches, registrar commits e convidar colaboradores."
        acao={(
          <a href={caminhoNovaObra} className="btn btn-primary" onClick={aoAbrirObra}>
            + Criar primeira obra
          </a>
        )}
      />
    );
  }

  const filtradas = filtrarObras(obras, busca);
  const textoTotal = filtradas.length === obras.length
    ? `${obras.length} obra(s)`
    : `${filtradas.length} de ${obras.length} obra(s)`;

  return (
    <>
      <section className="panel shelf-controls" aria-label="Filtrar obras">
        <div className="shelf-search-wrap">
          <svg
            className="shelf-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
            <path d="M20 20L16.2 16.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className="input shelf-search-input"
            aria-label="Buscar obra por título"
            placeholder="Buscar obra por título…"
            value={busca}
            onChange={(evento) => definirBusca(evento.target.value)}
          />
        </div>
        <div className="actions-row">
          <span className="shelf-count" role="status">{textoTotal}</span>
          {busca.trim().length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => definirBusca('')}
            >
              Limpar
            </button>
          )}
        </div>
      </section>

      {filtradas.length === 0 ? (
        <StatePanel
          tipo="empty"
          titulo="Nenhuma obra encontrada"
          mensagem={`Não encontramos nenhuma obra com "${busca.trim()}".`}
          acao={(
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => definirBusca('')}>
              Mostrar todas as obras
            </button>
          )}
        />
      ) : (
        <ul className="shelf-grid" role="list">
          {filtradas.map((obra, indice) => (
            <StaggerCard key={obra.idLivro} indice={indice} className="book-volume">
              <div className="book-volume-spine" aria-hidden="true">
                <svg className="book-spine-git" width="10" height="84" viewBox="0 0 10 84" fill="none">
                  <line x1="5" y1="8" x2="5" y2="76" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="5" cy="16" r="2.4" fill="currentColor" />
                  <circle cx="5" cy="42" r="2.4" fill="#4D0909" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="5" cy="68" r="2.4" fill="currentColor" fillOpacity="0.7" />
                </svg>
              </div>
              <div className="book-volume-body">
                <div className="book-volume-head">
                  <h2 className="book-volume-title">
                    <a href={caminhoObra(obra.idLivro)} onClick={aoAbrirObra}>
                      {obra.nomeLivro}
                    </a>
                  </h2>
                  {obra.versao !== undefined && obra.versao !== null && (
                    <span className="badge badge-info">v{obra.versao}</span>
                  )}
                </div>

                <div className="book-volume-meta">
                  <span className="book-volume-branch">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="7" cy="6" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <circle cx="7" cy="18" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
                      <path d="M7 8.5V15.5M7 15.5C7 12.2 10.5 11.5 14.5 9.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <span>main</span>
                  </span>
                  <svg className="book-volume-rail" width="52" height="12" viewBox="0 0 52 12" fill="none" aria-hidden="true">
                    <line x1="4" y1="6" x2="48" y2="6" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1.4" />
                    <circle cx="6" cy="6" r="2.2" fill="var(--color-primary)" />
                    <circle cx="26" cy="6" r="2.2" fill="var(--color-bg)" stroke="var(--color-primary)" strokeWidth="1.5" />
                    <circle cx="46" cy="6" r="2.2" fill="var(--color-primary)" fillOpacity="0.45" />
                  </svg>
                </div>

                {obra.descricao?.trim() ? (
                  <p className="book-volume-desc">{obra.descricao}</p>
                ) : (
                  <p className="book-volume-desc book-volume-desc-empty">
                    Sem sinopse cadastrada ainda.
                  </p>
                )}

                {(() => {
                  const sinal = sinais[obra.idLivro];
                  if (!sinal || (sinal.branchesProntas === 0 && sinal.prsAbertos === 0)) return null;
                  return (
                    <div className="book-volume-signals">
                      {sinal.branchesProntas > 0 && (
                        <a
                          href={caminhoObra(obra.idLivro, 'pull-requests')}
                          className="book-signal-pill is-pr-ready"
                          onClick={aoAbrirObra}
                        >
                          <span className="book-signal-dot" aria-hidden="true" />
                          <span>
                            {sinal.branchesProntas === 1
                              ? '1 branch pronta para PR'
                              : `${sinal.branchesProntas} branches prontas para PR`}
                          </span>
                        </a>
                      )}
                      {sinal.prsAbertos > 0 && (
                        <a
                          href={caminhoObra(obra.idLivro, 'pull-requests')}
                          className="book-signal-pill is-pr-open"
                          onClick={aoAbrirObra}
                        >
                          <span>
                            {sinal.prsAbertos === 1 ? '1 PR aberto' : `${sinal.prsAbertos} PRs abertos`}
                          </span>
                        </a>
                      )}
                    </div>
                  );
                })()}

                <div className="book-volume-footer">
                  <div className="book-volume-shortcuts">
                    <a
                      href={caminhoObra(obra.idLivro, 'editor')}
                      className="btn btn-secondary btn-sm btn-with-icon"
                      onClick={aoAbrirObra}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M15.5 4.5L19.5 8.5L9.2 18.8L4.5 19.5L5.2 14.8L15.5 4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>Editor</span>
                    </a>
                    <a
                      href={caminhoObra(obra.idLivro, 'historico')}
                      className="btn btn-secondary btn-sm btn-with-icon"
                      onClick={aoAbrirObra}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                        <path d="M12 3V9M12 15V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                      <span>Histórico</span>
                    </a>
                    <a
                      href={caminhoObra(obra.idLivro, 'pull-requests')}
                      className="btn btn-secondary btn-sm btn-with-icon"
                      onClick={aoAbrirObra}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="6.5" cy="6.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
                        <circle cx="6.5" cy="17.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
                        <circle cx="17.5" cy="17.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
                        <path d="M6.5 8.7V15.3M17.5 15.3V9.5C17.5 7.7 16.1 6.5 14.2 6.5H12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                      <span>PRs</span>
                    </a>
                  </div>
                  <a
                    href={caminhoObra(obra.idLivro)}
                    className="btn btn-primary btn-sm"
                    onClick={aoAbrirObra}
                  >
                    Abrir →
                  </a>
                </div>
              </div>
            </StaggerCard>
          ))}
        </ul>
      )}
    </>
  );
}

export function CatalogoObras({ aoAbrirObra }: AbrirObra) {
  const { api, sessao } = useAuth();
  const { lerCacheAba, salvarCacheAba } = useCacheAbas();
  const idUsuario = sessao ? lerIdUsuario(sessao.token) : null;
  const [catalogo, definirCatalogo] = useState<Catalogo>(() => {
    const emCache = lerCacheAba<Obra[]>(CHAVE_CACHE_OBRAS);
    return emCache ? { tipo: 'pronto', obras: emCache } : { tipo: 'carregando' };
  });
  const [sinais, definirSinais] = useState<Record<string, SinalObra>>(
    () => lerCacheAba<Record<string, SinalObra>>(CHAVE_CACHE_SINAIS) ?? {},
  );
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    void listarObras(api, signal).then((obras) => {
      if (signal.aborted) return;
      if (!salvarCacheAba(CHAVE_CACHE_OBRAS, obras)) return;
      definirCatalogo({ tipo: 'pronto', obras });

      const amostra = obras.slice(0, 12);
      void Promise.allSettled(
        amostra.map(async (obra) => {
          const [branches, prs] = await Promise.all([
            listarBranchesDaObra(api, obra.idLivro, signal).catch(() => [] as Branch[]),
            listarPullRequests(api, obra.idLivro, signal).catch(() => [] as PullRequest[]),
          ]);
          const prontas = branches.filter(
            (b) =>
              !b.main
              && (obra.idDono === idUsuario || b.idAutor === idUsuario)
              && avaliarEstadoBranchPr(b, prs).tipo === 'pronta-para-pr',
          );
          const prsAbertos = prs.filter((p) => p.status === 'ABERTA').length;
          return [
            obra.idLivro,
            {
              branchesProntas: prontas.length,
              prsAbertos,
            } satisfies SinalObra,
          ] as const;
        }),
      ).then((resultados) => {
        if (signal.aborted) return;
        const mapa: Record<string, SinalObra> = {};
        for (const r of resultados) {
          if (r.status === 'fulfilled') {
            mapa[r.value[0]] = r.value[1];
          }
        }
        if (!salvarCacheAba(CHAVE_CACHE_SINAIS, mapa)) return;
        definirSinais(mapa);
      });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      if (lerCacheAba<Obra[]>(CHAVE_CACHE_OBRAS)) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar as obras.';
      definirCatalogo({ tipo: 'erro', mensagem });
    });
    return () => controlador.abort();
  }, [api, idUsuario, tentativa, lerCacheAba, salvarCacheAba]);

  function tentarNovamente() {
    definirCatalogo({ tipo: 'carregando' });
    definirTentativa((anterior) => anterior + 1);
  }

  return (
    <section aria-label="Lista de obras" className="obra-conteudo">
      <FadeSwitch chave={catalogo.tipo} className="obra-conteudo">
        {catalogo.tipo === 'carregando' && (
          <StatePanel tipo="loading" mensagem="Carregando sua estante de obras…" />
        )}
        {catalogo.tipo === 'erro' && (
          <StatePanel
            tipo="error"
            titulo="Não foi possível carregar suas obras"
            mensagem={catalogo.mensagem}
            acao={(
              <button type="button" className="btn btn-primary btn-sm" onClick={tentarNovamente}>
                Tentar novamente
              </button>
            )}
          />
        )}
        {catalogo.tipo === 'pronto' && (
          <ListaObras obras={catalogo.obras} sinais={sinais} aoAbrirObra={aoAbrirObra} />
        )}
      </FadeSwitch>
    </section>
  );
}
