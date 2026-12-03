import { useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { ThemedSelect } from '../../shared/components/ThemedSelect';
import { useAuth } from '../auth/AuthProvider';
import { criarPullRequest } from './pullRequests.api';
import type { Branch } from './pullRequests.api';

export function FormularioPullRequest({ origens, destino, idBranchOrigem, aoAbrir }: {
  origens: Branch[];
  destino: Branch;
  idBranchOrigem: string | null;
  aoAbrir: (idPullRequest: string) => void;
}) {
  const { api } = useAuth();
  const { executar, emAndamento, erro } = useMutacao('Não foi possível abrir o pull request.');
  const origemSugerida = origens.find((branch) => branch.idBranch === idBranchOrigem)?.idBranch;
  const [origem, definirOrigem] = useState(origemSugerida ?? '');
  const [titulo, definirTitulo] = useState('');
  const [descricao, definirDescricao] = useState('');
  const [tituloInvalido, definirTituloInvalido] = useState(false);
  const campoTitulo = useRef<HTMLInputElement>(null);
  const idOrigem = useId();
  const idDestino = useId();
  const idTitulo = useId();
  const idDescricao = useId();
  const idErro = useId();
  const mensagem = tituloInvalido ? 'Informe um título de até 150 caracteres.' : erro;
  const opcoesOrigem = useMemo(
    () => origens.map((branch) => ({ value: branch.idBranch, label: branch.nome })),
    [origens],
  );

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!origens.some((branch) => branch.idBranch === origem)) return;
    const tituloLimpo = titulo.trim();
    if (!tituloLimpo || tituloLimpo.length > 150) {
      definirTituloInvalido(true);
      campoTitulo.current?.focus();
      return;
    }
    void executar((signal) => criarPullRequest(api, {
      idBranchOrigem: origem,
      idBranchDestino: destino.idBranch,
      titulo: tituloLimpo,
      descricao: descricao.trim() ? descricao : null,
    }, signal), (proposta) => aoAbrir(proposta.idPullRequest));
  }

  return (
    <form className="editorial-form" onSubmit={enviar} noValidate>
      <fieldset disabled={emAndamento}>
        {!origem && idBranchOrigem && !origemSugerida && (
          <div className="alert alert-warning" role="status">
            A branch indicada pelo editor não está disponível. Selecione uma branch de origem abaixo.
          </div>
        )}

        <div className="modal-row-2">
          <div className="field">
            <label htmlFor={idOrigem}>Branch de origem</label>
            <ThemedSelect
              id={idOrigem}
              value={origem}
              options={opcoesOrigem}
              onChange={definirOrigem}
              placeholder="Selecione a branch"
              disabled={emAndamento}
              ariaLabel="Branch de origem"
            />
          </div>

          <div className="field">
            <label htmlFor={idDestino}>Branch de destino</label>
            <input id={idDestino} className="input" value={destino.nome} readOnly />
          </div>
        </div>

        <div className="field">
          <label htmlFor={idTitulo}>Título da proposta</label>
          <input
            id={idTitulo}
            ref={campoTitulo}
            className="input"
            value={titulo}
            required
            maxLength={150}
            placeholder="Ex.: Revisão do capítulo 3 e ajustes no prólogo"
            aria-invalid={tituloInvalido || undefined}
            aria-describedby={tituloInvalido ? idErro : undefined}
            onChange={(evento) => {
              definirTitulo(evento.target.value);
              definirTituloInvalido(false);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor={idDescricao}>Descrição (opcional)</label>
          <textarea
            id={idDescricao}
            className="textarea"
            value={descricao}
            rows={5}
            placeholder="Descreva o que foi alterado nesta branch para facilitar a revisão…"
            onChange={(evento) => definirDescricao(evento.target.value)}
          />
        </div>

        <div className="alert alert-info" role="note">
          A proposta inclui automaticamente as alterações já registradas em commits na branch selecionada.
        </div>

        {mensagem && (
          <div id={idErro} className="alert alert-error" role="alert">
            {mensagem}
          </div>
        )}

        <div className="actions-row">
          <button type="submit" className="btn btn-primary" disabled={!origem || emAndamento}>
            {emAndamento ? 'Abrindo…' : 'Abrir Pull Request'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
