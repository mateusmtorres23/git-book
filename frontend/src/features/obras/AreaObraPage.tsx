import { useEffect, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { caminhoObra } from '../../app/rotas';
import type { RotaObra } from '../../app/rotas';
import { FadeSwitch } from '../../shared/components/MotionBlocks';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import { lerIdUsuario } from '../auth/usuarioSessao';
import type { ContextoObra } from '../books/useBookContext';
import { ColaboradoresObra } from '../colaboradores/ColaboradoresObra';
import { AberturaPullRequest } from '../pull-requests/AberturaPullRequest';
import { DetalhePullRequest } from '../pull-requests/DetalhePullRequest';
import { ListaPullRequests } from '../pull-requests/ListaPullRequests';
import { ResumoObra } from './ResumoObra';
import { carregarAreaDaObra } from './obras.api';
import type { AreaObra, Obra } from './obras.api';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; area: AreaObra }
  | { tipo: 'erro'; mensagem: string; podeRepetir: boolean };

export function AreaObraPage({ rota, contexto, seguirLink, aoAbrirPullRequest }: {
  rota: RotaObra;
  contexto: ContextoObra;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoAbrirPullRequest: (idPullRequest: string) => void;
}) {
  const { api, sessao } = useAuth();
  const idUsuario = sessao && lerIdUsuario(sessao.token);
  const { idLivro } = rota;
  const [estado, definirEstado] = useState<Estado>(() => {
    if (contexto.livro && contexto.livro.idLivro === idLivro && contexto.meuPapel) {
      return {
        tipo: 'pronto',
        area: {
          obra: contexto.livro,
          papel: contexto.meuPapel,
        },
      };
    }
    return { tipo: 'carregando' };
  });
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    if (!idUsuario) return;

    const controlador = new AbortController();
    const { signal } = controlador;
    void carregarAreaDaObra(api, idLivro, idUsuario, signal).then((area) => {
      if (signal.aborted) return;
      definirEstado(area ? { tipo: 'pronto', area }
        : { tipo: 'erro', mensagem: 'Seu vínculo com a obra não foi encontrado.', podeRepetir: false });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar a obra.';
      const podeRepetir = !(erro instanceof ErroApi && [403, 404].includes(erro.status));
      definirEstado({ tipo: 'erro', mensagem, podeRepetir });
    });
    return () => controlador.abort();
  }, [api, idLivro, idUsuario, tentativa]);

  function atualizar(obra: Obra) {
    definirEstado((atual) => atual.tipo === 'pronto' ? { ...atual, area: { ...atual.area, obra } } : atual);
    contexto.recarregar();
  }

  const podeGerenciar = estado.tipo === 'pronto' && estado.area.papel === 'GESTOR';
  const podeAbrirPullRequest = podeGerenciar || (estado.tipo === 'pronto' && estado.area.papel === 'ESCRITOR');

  return (
    <div className="obra-conteudo">
      {!idUsuario ? (
        <StatePanel tipo="error" mensagem="Não foi possível identificar o usuário da sessão." />
      ) : (
        <FadeSwitch chave={estado.tipo} className="obra-conteudo">
          {estado.tipo === 'carregando' && (
            <StatePanel tipo="loading" mensagem="Carregando obra…" />
          )}
          {estado.tipo === 'erro' && (
            <StatePanel
              tipo="error"
              mensagem={estado.mensagem}
              acao={estado.podeRepetir ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    definirEstado({ tipo: 'carregando' });
                    definirTentativa((atual) => atual + 1);
                  }}
                >
                  Tentar novamente
                </button>
              ) : undefined}
            />
          )}
          {estado.tipo === 'pronto' && (
            <>
              {rota.secao === 'obra' && (
                <ResumoObra
                  obra={estado.area.obra}
                  contexto={contexto}
                  podeGerenciar={podeGerenciar}
                  seguirLink={seguirLink}
                  aoAtualizar={atualizar}
                />
              )}
              {rota.secao === 'colaboradores' && (podeGerenciar ? (
                <ColaboradoresObra
                  idLivro={idLivro}
                  idDono={estado.area.obra.idDono}
                  contexto={contexto}
                />
              ) : (
                <div className="alert alert-error" role="alert">
                  A gestão de colaboradores é restrita ao dono da obra.
                </div>
              ))}
              {rota.secao === 'pull-requests' && (
                <ListaPullRequests
                  idLivro={idLivro}
                  idUsuario={idUsuario}
                  papel={estado.area.papel}
                  podeAbrir={podeAbrirPullRequest}
                  seguirLink={seguirLink}
                />
              )}
              {rota.secao === 'novoPullRequest' && (
                <>
                  <a
                    href={caminhoObra(idLivro, 'pull-requests')}
                    className="back-link-inline"
                    onClick={seguirLink}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Voltar para Pull Requests</span>
                  </a>
                  <header className="page-header">
                    <div>
                      <h1 className="page-title">Abrir Pull Request</h1>
                      <p className="muted-text">
                        Proponha a integração de uma branch de trabalho para a versão oficial <code>main</code>.
                      </p>
                    </div>
                  </header>
                  {podeAbrirPullRequest ? (
                    <AberturaPullRequest
                      key={rota.idBranchOrigem ?? ''}
                      idLivro={idLivro}
                      idUsuario={idUsuario}
                      papel={estado.area.papel}
                      idBranchOrigem={rota.idBranchOrigem}
                      aoAbrir={aoAbrirPullRequest}
                    />
                  ) : (
                    <div className="alert alert-error" role="alert">
                      Seu papel nesta obra não permite abrir pull requests.
                    </div>
                  )}
                </>
              )}
              {rota.secao === 'pullRequest' && (
                <>
                  <a
                    href={caminhoObra(idLivro, 'pull-requests')}
                    className="back-link-inline"
                    onClick={seguirLink}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Voltar para Pull Requests</span>
                  </a>
                  <DetalhePullRequest
                    key={rota.idPullRequest}
                    idLivro={idLivro}
                    idPullRequest={rota.idPullRequest}
                    idUsuario={idUsuario}
                    papel={estado.area.papel}
                    contexto={contexto}
                  />
                </>
              )}
            </>
          )}
        </FadeSwitch>
      )}
    </div>
  );
}
