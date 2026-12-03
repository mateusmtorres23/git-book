import { useCallback, useState } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useMutacao } from '../../api/useMutacao';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import type { ContextoObra } from '../books/useBookContext';
import { listarColaboracoesDaObra } from '../obras/obras.api';
import type { PapelObra } from '../obras/obras.api';
import { DecisaoPullRequest } from '../pull-requests/DecisaoPullRequest';
import { podeDecidirPullRequest } from '../pull-requests/apresentacaoPullRequest';
import type { ResultadoDaDecisao } from '../pull-requests/decisaoPullRequest.api';
import type { PullRequest } from '../pull-requests/pullRequests.api';
import { ListaSugestoes } from './ListaSugestoes';
import { NovaSugestao } from './NovaSugestao';
import { podeRetirarSugestao } from './regrasSugestao';
import { criarSugestao, listarSugestoes, retirarSugestao } from './sugestoes.api';
import type { DadosSugestao, Sugestao } from './sugestoes.api';

export function RevisaoEditorial({
  idLivro,
  idUsuario,
  papel,
  proposta,
  nomeOrigem,
  nomeDestino,
  contexto,
  aoDecidir,
}: {
  idLivro: string;
  idUsuario: string;
  papel: PapelObra;
  proposta: PullRequest;
  nomeOrigem: string;
  nomeDestino: string;
  contexto: ContextoObra;
  aoDecidir: (resultado: ResultadoDaDecisao) => void;
}) {
  const { api } = useAuth();
  const { idPullRequest, status } = proposta;
  const [confirmacao, definirConfirmacao] = useState('');
  const { executar, emAndamento, erro } = useMutacao('Não foi possível atualizar as sugestões.');
  const consulta = useCallback((signal: AbortSignal) =>
    listarSugestoes(api, idPullRequest, signal), [api, idPullRequest]);
  const { estado, repetir, atualizarDados } = useConsulta(consulta, 'Não foi possível carregar as sugestões.');
  const consultaEquipe = useCallback((signal: AbortSignal) => papel === 'GESTOR' && status === 'ABERTA'
    ? listarColaboracoesDaObra(api, idLivro, signal) : Promise.resolve([]), [api, idLivro, papel, status]);
  const equipe = useConsulta(consultaEquipe, 'Não foi possível verificar os papéis para retirada.');

  function registrar(sugestao: Sugestao, mensagem: string) {
    atualizarDados((dados) => dados.some((item) => item.idSugestao === sugestao.idSugestao)
      ? dados.map((item) => item.idSugestao === sugestao.idSugestao ? sugestao : item)
      : [...dados, sugestao]);
    definirConfirmacao(mensagem);
  }

  function criar(dados: DadosSugestao, limpar: () => void) {
    void executar((signal) => criarSugestao(api, idPullRequest, dados, signal), (sugestao) => {
      registrar(sugestao, 'Sugestão registrada.');
      limpar();
    });
  }

  function retirar(idSugestao: string) {
    void executar((signal) => retirarSugestao(api, idSugestao, signal), (sugestao) =>
      registrar(sugestao, 'Sugestão retirada.'));
  }

  const pendentes = estado.tipo === 'pronto' && estado.dados.some((sugestao) => sugestao.status === 'PENDENTE');
  const bloqueioAprovacao = pendentes
    ? 'Sugestões pendentes bloqueiam a aprovação deste Pull Request.'
    : estado.tipo === 'carregando' || emAndamento
      ? 'Aguarde a verificação das sugestões.'
      : null;

  return (
    <>
      <section className="panel" aria-labelledby="titulo-sugestoes-revisao">
        <div className="card-head">
          <div>
            <h2 id="titulo-sugestoes-revisao" className="section-title">Sugestões de revisão</h2>
            <p className="muted-text">
              Apontamentos sobre trechos específicos dos capítulos submetidos neste Pull Request.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-with-icon"
            disabled={emAndamento || estado.tipo === 'carregando'}
            onClick={() => {
              definirConfirmacao('');
              repetir();
              equipe.repetir();
            }}
          >
            <span>{estado.tipo === 'carregando' ? 'Atualizando…' : 'Atualizar sugestões'}</span>
            <svg
              className={estado.tipo === 'carregando' ? 'reload-icon is-spinning' : 'reload-icon'}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5M20 4v4.5h-4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {estado.tipo === 'carregando' && (
          <StatePanel tipo="loading" compacto mensagem="Carregando sugestões…" />
        )}
        {estado.tipo === 'erro' && (
          <div className="alert alert-error" role="alert">{estado.mensagem}</div>
        )}
        {equipe.estado.tipo === 'erro' && (
          <div className="alert alert-error" role="alert">{equipe.estado.mensagem}</div>
        )}
        {erro && <div className="alert alert-error" role="alert">{erro}</div>}
        {(emAndamento || confirmacao) && (
          <div className="alert alert-success" role="status">
            {emAndamento ? 'Atualizando sugestões…' : confirmacao}
          </div>
        )}

        {estado.tipo === 'pronto' && (
          <ListaSugestoes
            sugestoes={estado.dados}
            obterNomeUsuario={contexto.obterNomeUsuario}
            aoRetirar={retirar}
            desabilitado={emAndamento}
            podeRetirar={(sugestao) => podeRetirarSugestao(
              sugestao,
              status,
              papel,
              idUsuario,
              equipe.estado.tipo === 'pronto' ? equipe.estado.dados : null,
            )}
          />
        )}

        {status === 'ABERTA' && papel === 'REVISOR' && (
          <NovaSugestao
            idPullRequest={idPullRequest}
            enviando={emAndamento || estado.tipo !== 'pronto'}
            aoCriar={criar}
          />
        )}
      </section>

      {podeDecidirPullRequest(papel, status) && (
        <DecisaoPullRequest
          idPullRequest={idPullRequest}
          tituloProposta={proposta.titulo}
          nomeOrigem={nomeOrigem}
          nomeDestino={nomeDestino}
          aoDecidir={aoDecidir}
          bloqueioAprovacao={bloqueioAprovacao}
        />
      )}
    </>
  );
}
