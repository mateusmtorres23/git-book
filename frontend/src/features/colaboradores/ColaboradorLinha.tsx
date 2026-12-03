import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { useAuth } from '../auth/AuthProvider';
import type { Colaboracao } from '../obras/obras.api';
import { alterarCargo, removerColaborador } from './colaboracoes.api';

export function ColaboradorLinha({ colaboracao, ehDono, aoAtualizar, aoRemover }: {
  colaboracao: Colaboracao;
  ehDono: boolean;
  aoAtualizar: (colaboracao: Colaboracao) => void;
  aoRemover: (idColaboracao: string) => void;
}) {
  const { api } = useAuth();
  const { executar, emAndamento, erro } = useMutacao('Não foi possível atualizar os colaboradores.');
  const [cargo, definirCargo] = useState(colaboracao.cargo);
  const { idUsuario, idColaboracao } = colaboracao;
  const idTitulo = useId();
  const podeSalvar = cargo !== 'GESTOR' && cargo !== colaboracao.cargo;

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ehDono || !podeSalvar) return;
    void executar((signal) => alterarCargo(api, idColaboracao, cargo, signal), (salva) => {
      definirCargo(salva.cargo);
      aoAtualizar(salva);
    });
  }

  function remover() {
    if (ehDono || emAndamento || !window.confirm(`Remover o acesso do usuário ${idUsuario} a esta obra?`)) return;
    void executar((signal) => removerColaborador(api, idColaboracao, signal), () => aoRemover(idColaboracao));
  }

  return (
    <li className="colaborador-item">
      <h3 id={idTitulo}>ID do usuário <code>{idUsuario}</code></h3>
      {ehDono ? <p>Gestor da obra</p> : (
        <form onSubmit={salvar}>
          <fieldset className="obra-acoes" disabled={emAndamento} aria-labelledby={idTitulo}>
            <label>
              Papel
              <select value={cargo} onChange={(evento) => {
                const selecionado = evento.target.value;
                if (selecionado === 'ESCRITOR' || selecionado === 'REVISOR') definirCargo(selecionado);
              }}>
                {colaboracao.cargo === 'GESTOR' && <option value="GESTOR" disabled>Colaborador</option>}
                <option value="ESCRITOR">Escritor</option>
                <option value="REVISOR">Revisor</option>
              </select>
            </label>
            <button type="submit" disabled={!podeSalvar}>Salvar papel</button>
            <button type="button" onClick={remover}>Remover</button>
          </fieldset>
        </form>
      )}
      {erro && <p role="alert">{erro}</p>}
    </li>
  );
}
