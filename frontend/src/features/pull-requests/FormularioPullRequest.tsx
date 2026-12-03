import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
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
  const idErro = useId();
  const mensagem = tituloInvalido ? 'Informe um título de até 150 caracteres.' : erro;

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
    <form className="obra-form" onSubmit={enviar}>
      <fieldset disabled={emAndamento}>
        {!origem && idBranchOrigem && !origemSugerida && (
          <p role="status">A branch indicada pelo editor não está disponível. Selecione uma origem.</p>
        )}
        <label>
          Branch de origem
          <select value={origem} required onChange={(evento) => definirOrigem(evento.target.value)}>
            <option value="">Selecione a branch de origem</option>
            {origens.map((branch) => <option key={branch.idBranch} value={branch.idBranch}>{branch.nome}</option>)}
          </select>
        </label>
        <label>Branch de destino<input value={destino.nome} readOnly /></label>
        <label>
          Título
          <input ref={campoTitulo} value={titulo} required maxLength={150}
            aria-invalid={tituloInvalido || undefined} aria-describedby={tituloInvalido ? idErro : undefined}
            onChange={(evento) => {
              definirTitulo(evento.target.value);
              definirTituloInvalido(false);
            }} />
        </label>
        <label>
          Descrição (opcional)
          <textarea value={descricao} rows={5} onChange={(evento) => definirDescricao(evento.target.value)} />
        </label>
        <p>A proposta inclui as alterações já registradas em commits.</p>
        <div className="obra-acoes">
          <button type="submit" className="obra-primario" disabled={!origem}>
            {emAndamento ? 'Abrindo…' : 'Abrir pull request'}
          </button>
        </div>
      </fieldset>
      {mensagem && <p id={idErro} role="alert">{mensagem}</p>}
    </form>
  );
}
