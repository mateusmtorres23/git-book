import { useEffect, useId, useRef, useState } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { ConfirmModal } from '../../shared/components/ModalDialog';
import { useAuth } from '../auth/AuthProvider';
import { executarDecisao } from './decisaoPullRequest.api';
import type { PedidoDeDecisao, ResultadoDaDecisao } from './decisaoPullRequest.api';

type ModalDecisao = 'aprovar' | 'rejeitar' | null;

export function DecisaoPullRequest({
  idPullRequest,
  tituloProposta,
  nomeOrigem,
  nomeDestino,
  aoDecidir,
  bloqueioAprovacao,
}: {
  idPullRequest: string;
  tituloProposta: string;
  nomeOrigem: string;
  nomeDestino: string;
  aoDecidir: (resultado: ResultadoDaDecisao) => void;
  bloqueioAprovacao?: string | null;
}) {
  const { api } = useAuth();
  const { executar, erro, emAndamento } = useMutacao('Não foi possível registrar a decisão.');
  const [modalAberto, definirModalAberto] = useState<ModalDecisao>(null);
  const [justificativa, definirJustificativa] = useState('');
  const [invalida, definirInvalida] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const idJustificativa = useId();
  const idErroModal = useId();

  useEffect(() => {
    if (modalAberto !== 'rejeitar') return;
    const frame = window.requestAnimationFrame(() => campo.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [modalAberto]);

  function fecharModal() {
    if (emAndamento) return;
    definirModalAberto(null);
    definirJustificativa('');
    definirInvalida(false);
  }

  function enviar(pedido: PedidoDeDecisao) {
    if (pedido.tipo === 'aprovar' && bloqueioAprovacao) return;
    void executar(
      (signal) => executarDecisao(api, idPullRequest, pedido, signal),
      (resultado) => {
        definirModalAberto(null);
        definirJustificativa('');
        definirInvalida(false);
        aoDecidir(resultado);
      },
    );
  }

  function confirmarAprovacao() {
    enviar({ tipo: 'aprovar' });
  }

  function confirmarRejeicao() {
    const motivo = justificativa.trim();
    if (!motivo) {
      definirInvalida(true);
      campo.current?.focus();
      return;
    }
    enviar({ tipo: 'rejeitar', justificativa: motivo });
  }

  return (
    <section className="panel" aria-labelledby="titulo-decisao-pr">
      <div>
        <h2 id="titulo-decisao-pr" className="section-title">Decisão da proposta</h2>
        <p className="muted-text">
          Aprovar integra as alterações na branch <code>{nomeDestino}</code>. Rejeitar encerra a proposta preservando os commits do autor.
        </p>
      </div>

      {bloqueioAprovacao && (
        <div className="alert alert-warning" role="status">
          {bloqueioAprovacao}
        </div>
      )}

      <div className="actions-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={emAndamento || Boolean(bloqueioAprovacao)}
          onClick={() => definirModalAberto('aprovar')}
        >
          Aprovar e integrar na {nomeDestino}
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={emAndamento}
          onClick={() => {
            definirInvalida(false);
            definirModalAberto('rejeitar');
          }}
        >
          Rejeitar Pull Request
        </button>
      </div>

      {erro && !modalAberto && (
        <div className="alert alert-error" role="alert">
          {erro}
        </div>
      )}

      <ConfirmModal
        aberto={modalAberto === 'aprovar'}
        titulo="Aprovar e integrar Pull Request?"
        descricao="As alterações aprovadas desta branch serão integradas à versão oficial da obra em um novo commit de merge."
        textoConfirmar={`Confirmar merge na ${nomeDestino}`}
        textoProcessando="Integrando…"
        variante="primary"
        processando={emAndamento}
        desabilitarConfirmar={Boolean(bloqueioAprovacao)}
        aoConfirmar={confirmarAprovacao}
        aoCancelar={fecharModal}
      >
        <div className="modal-pr-title-box">{tituloProposta}</div>
        <div className="modal-pr-flow">
          <code>{nomeOrigem}</code>
          <span className="modal-pr-flow-arrow" aria-hidden="true">→</span>
          <code>{nomeDestino}</code>
        </div>
        {erro && (
          <div className="alert alert-error" role="alert">
            {erro}
          </div>
        )}
      </ConfirmModal>

      <ConfirmModal
        aberto={modalAberto === 'rejeitar'}
        titulo="Rejeitar este Pull Request?"
        descricao="A proposta será encerrada sem alterar a versão oficial. Os commits do autor permanecem intactos na branch de origem."
        textoConfirmar="Confirmar rejeição"
        textoProcessando="Rejeitando…"
        variante="danger"
        processando={emAndamento}
        aoConfirmar={confirmarRejeicao}
        aoCancelar={fecharModal}
      >
        <div className="modal-pr-title-box is-danger">{tituloProposta}</div>
        <div className="modal-pr-flow">
          <code>{nomeOrigem}</code>
          <span className="modal-pr-flow-arrow" aria-hidden="true">→</span>
          <code>{nomeDestino}</code>
        </div>
        <div className="field">
          <label htmlFor={idJustificativa}>Justificativa da rejeição</label>
          <textarea
            id={idJustificativa}
            ref={campo}
            className="textarea"
            required
            rows={4}
            placeholder="Explique por que esta proposta não deve entrar na versão oficial…"
            value={justificativa}
            disabled={emAndamento}
            aria-invalid={invalida || undefined}
            aria-describedby={invalida ? idErroModal : undefined}
            onChange={(evento) => {
              definirJustificativa(evento.target.value);
              definirInvalida(false);
            }}
          />
        </div>
        {(invalida || erro) && (
          <div id={idErroModal} className="alert alert-error" role="alert">
            {invalida ? 'Informe a justificativa da rejeição antes de confirmar.' : erro}
          </div>
        )}
      </ConfirmModal>
    </section>
  );
}
