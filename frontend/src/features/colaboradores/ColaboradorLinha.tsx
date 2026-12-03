import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { ConfirmModal } from '../../shared/components/ModalDialog';
import { ThemedSelect } from '../../shared/components/ThemedSelect';
import { useAuth } from '../auth/AuthProvider';
import type { ParticipanteLivro } from '../books/books.api';
import type { Colaboracao } from '../obras/obras.api';
import { alterarCargo, removerColaborador } from './colaboracoes.api';

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function classeAvatar(cargo: Colaboracao['cargo'], ehDono: boolean): string {
  if (ehDono || cargo === 'GESTOR') return 'collab-avatar collab-avatar-gestor';
  if (cargo === 'ESCRITOR') return 'collab-avatar collab-avatar-escritor';
  return 'collab-avatar collab-avatar-revisor';
}

function classeBadgePapel(cargo: Colaboracao['cargo'], ehDono: boolean): string {
  if (ehDono || cargo === 'GESTOR') return 'badge badge-role-gestor';
  if (cargo === 'ESCRITOR') return 'badge badge-role-escritor';
  return 'badge badge-role-revisor';
}

function rotuloPapel(cargo: Colaboracao['cargo'], ehDono: boolean): string {
  if (ehDono || cargo === 'GESTOR') return 'Gestor';
  if (cargo === 'ESCRITOR') return 'Escritor';
  return 'Revisor';
}

export function ColaboradorLinha({ colaboracao, participante, nomeExibicao, ehDono, aoAtualizar, aoRemover }: {
  colaboracao: Colaboracao;
  participante?: ParticipanteLivro;
  nomeExibicao: string;
  ehDono: boolean;
  aoAtualizar: (colaboracao: Colaboracao) => void;
  aoRemover: (idColaboracao: string) => void;
}) {
  const { api } = useAuth();
  const { executar, emAndamento, erro } = useMutacao('Não foi possível atualizar os colaboradores.');
  const [cargo, definirCargo] = useState(colaboracao.cargo);
  const [confirmandoRemocao, definirConfirmandoRemocao] = useState(false);
  const { idColaboracao } = colaboracao;
  const idTitulo = useId();
  const idSelect = useId();
  const podeSalvar = cargo !== 'GESTOR' && cargo !== colaboracao.cargo;

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ehDono || !podeSalvar) return;
    void executar((signal) => alterarCargo(api, idColaboracao, cargo, signal), (salva) => {
      definirCargo(salva.cargo);
      aoAtualizar(salva);
    });
  }

  function confirmarRemocao() {
    if (ehDono || emAndamento) return;
    void executar(
      (signal) => removerColaborador(api, idColaboracao, signal),
      () => {
        definirConfirmandoRemocao(false);
        aoRemover(idColaboracao);
      },
    );
  }

  return (
    <li className="collab-card">
      <div className="collab-identity">
        <div className={classeAvatar(colaboracao.cargo, ehDono)} aria-hidden="true">
          {iniciais(nomeExibicao)}
        </div>
        <div className="collab-info">
          <div className="collab-name-row">
            <h3 id={idTitulo} className="collab-name">{nomeExibicao}</h3>
            <span className={classeBadgePapel(colaboracao.cargo, ehDono)}>
              {rotuloPapel(colaboracao.cargo, ehDono)}
            </span>
          </div>
          <p className="collab-sub">
            {participante?.email ?? (ehDono ? 'Dono responsável pela obra' : 'Colaborador vinculado')}
          </p>
        </div>
      </div>

      {ehDono ? (
        <span className="muted-text">Dono da obra</span>
      ) : (
        <form className="collab-controls" onSubmit={salvar}>
          <fieldset disabled={emAndamento} aria-labelledby={idTitulo}>
            <label htmlFor={idSelect} className="muted-text">Papel</label>
            <ThemedSelect
              id={idSelect}
              className="collab-select"
              compact
              value={cargo}
              options={[
                ...(colaboracao.cargo === 'GESTOR'
                  ? [{ value: 'GESTOR' as const, label: 'Colaborador', disabled: true }]
                  : []),
                { value: 'ESCRITOR' as const, label: 'Escritor' },
                { value: 'REVISOR' as const, label: 'Revisor' },
              ]}
              onChange={(selecionado) => {
                if (selecionado === 'ESCRITOR' || selecionado === 'REVISOR') definirCargo(selecionado);
              }}
              disabled={emAndamento}
              ariaLabel={`Papel de ${nomeExibicao}`}
            />
            <button type="submit" className="btn btn-secondary btn-sm" disabled={!podeSalvar || emAndamento}>
              {emAndamento ? 'Salvando…' : 'Salvar papel'}
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => definirConfirmandoRemocao(true)}
              disabled={emAndamento}
            >
              Remover
            </button>
          </fieldset>
        </form>
      )}

      {erro && (
        <div className="alert alert-error" role="alert" style={{ flexBasis: '100%' }}>
          {erro}
        </div>
      )}

      <ConfirmModal
        aberto={confirmandoRemocao}
        titulo="Remover colaborador da obra?"
        descricao={(
          <>
            O usuário <strong>{nomeExibicao}</strong> perderá acesso imediato às branches, prazos e revisões desta obra.
          </>
        )}
        textoConfirmar="Remover acesso"
        textoProcessando="Removendo…"
        variante="danger"
        processando={emAndamento}
        aoConfirmar={confirmarRemocao}
        aoCancelar={() => definirConfirmandoRemocao(false)}
      />
    </li>
  );
}
