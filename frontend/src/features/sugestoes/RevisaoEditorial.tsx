import { useCallback, useState } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useMutacao } from '../../api/useMutacao';
import { useAuth } from '../auth/AuthProvider';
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

export function RevisaoEditorial({ idLivro, idUsuario, papel, proposta, aoDecidir }: {
  idLivro: string;
  idUsuario: string;
  papel: PapelObra;
  proposta: PullRequest;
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
      registrar(sugestao, 'Sugestão criada.');
      limpar();
    });
  }

  function retirar(idSugestao: string) {
    void executar((signal) => retirarSugestao(api, idSugestao, signal), (sugestao) =>
      registrar(sugestao, 'Sugestão retirada.'));
  }

  const pendentes = estado.tipo === 'pronto' && estado.dados.some((sugestao) => sugestao.status === 'PENDENTE');
  const bloqueioAprovacao = pendentes ? 'Sugestões pendentes bloqueiam a aprovação.'
    : estado.tipo === 'carregando' || emAndamento ? 'Aguarde a verificação das sugestões.' : null;

  return (
    <>
      <section aria-label="Sugestões de revisão">
        <header className="obra-acoes pr-cabecalho">
          <h3>Sugestões de revisão</h3>
          <button type="button" disabled={emAndamento || estado.tipo === 'carregando'} onClick={() => {
            definirConfirmacao('');
            repetir();
            equipe.repetir();
          }}>Atualizar sugestões</button>
        </header>
        {estado.tipo === 'carregando' && <p role="status">Carregando sugestões…</p>}
        {estado.tipo === 'erro' && <p role="alert">{estado.mensagem}</p>}
        {equipe.estado.tipo === 'erro' && <p role="alert">{equipe.estado.mensagem}</p>}
        {erro && <p role="alert">{erro}</p>}
        <p className="pr-resultado" role="status">{emAndamento ? 'Atualizando sugestões…' : confirmacao}</p>
        {estado.tipo === 'pronto' && <ListaSugestoes sugestoes={estado.dados} aoRetirar={retirar}
          desabilitado={emAndamento} podeRetirar={(sugestao) => podeRetirarSugestao(sugestao, status, papel,
            idUsuario, equipe.estado.tipo === 'pronto' ? equipe.estado.dados : null)} />}
        {status === 'ABERTA' && papel === 'REVISOR' && (
          <NovaSugestao idPullRequest={idPullRequest}
            enviando={emAndamento || estado.tipo !== 'pronto'} aoCriar={criar} />
        )}
      </section>
      {podeDecidirPullRequest(papel, status) && (
        <DecisaoPullRequest idPullRequest={idPullRequest} aoDecidir={aoDecidir} bloqueioAprovacao={bloqueioAprovacao} />
      )}
    </>
  );
}
