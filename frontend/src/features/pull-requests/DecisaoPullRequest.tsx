import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { useAuth } from '../auth/AuthProvider';
import { executarDecisao } from './decisaoPullRequest.api';
import type { PedidoDeDecisao, ResultadoDaDecisao } from './decisaoPullRequest.api';

export function DecisaoPullRequest({ idPullRequest, aoDecidir, bloqueioAprovacao }: {
  idPullRequest: string;
  aoDecidir: (resultado: ResultadoDaDecisao) => void;
  bloqueioAprovacao?: string | null;
}) {
  const { api } = useAuth();
  const { executar, erro, emAndamento } = useMutacao('Não foi possível registrar a decisão.');
  const [rejeitando, definirRejeitando] = useState(false);
  const [justificativa, definirJustificativa] = useState('');
  const [invalida, definirInvalida] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const idErro = useId();
  const mensagem = invalida ? 'Informe a justificativa da rejeição.' : erro;

  function enviar(pedido: PedidoDeDecisao) {
    if (pedido.tipo === 'aprovar' && bloqueioAprovacao) return;
    void executar((signal) => executarDecisao(api, idPullRequest, pedido, signal), aoDecidir);
  }

  function rejeitar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const motivo = justificativa.trim();
    if (!motivo) {
      definirInvalida(true);
      campo.current?.focus();
      return;
    }
    enviar({ tipo: 'rejeitar', justificativa: motivo });
  }

  function cancelar() {
    definirRejeitando(false);
    definirJustificativa('');
    definirInvalida(false);
  }

  return (
    <section>
      <h3>Decisão da proposta</h3>
      {bloqueioAprovacao && <p role="status">{bloqueioAprovacao}</p>}
      {rejeitando ? (
        <form className="obra-form" onSubmit={rejeitar}>
          <fieldset disabled={emAndamento}>
            <label>
              Justificativa da rejeição
              <textarea ref={campo} required rows={4} value={justificativa}
                aria-invalid={invalida || undefined} aria-describedby={invalida ? idErro : undefined}
                onChange={(evento) => {
                  definirJustificativa(evento.target.value);
                  definirInvalida(false);
                }} />
            </label>
            <div className="obra-acoes">
              <button type="submit">{emAndamento ? 'Rejeitando…' : 'Confirmar rejeição'}</button>
              <button type="button" onClick={cancelar}>Cancelar</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="obra-acoes">
          <button type="button" className="obra-primario" disabled={emAndamento || Boolean(bloqueioAprovacao)}
            onClick={() => enviar({ tipo: 'aprovar' })}>
            {emAndamento ? 'Integrando…' : 'Aprovar e integrar'}
          </button>
          <button type="button" disabled={emAndamento} onClick={() => definirRejeitando(true)}>
            Rejeitar pull request
          </button>
        </div>
      )}
      {mensagem && <p id={idErro} role="alert">{mensagem}</p>}
    </section>
  );
}
