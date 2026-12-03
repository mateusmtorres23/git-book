import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { CargoColaborador, Colaboracao } from '../obras/obras.api';
import { adicionarColaborador } from './colaboracoes.api';
import { useMutacaoColaborador } from './useMutacaoColaborador';

export function AdicionarColaborador({ idLivro, aoAdicionar }: {
  idLivro: string;
  aoAdicionar: (colaboracao: Colaboracao) => void;
}) {
  const { api } = useAuth();
  const { executar, erro, emAndamento } = useMutacaoColaborador();
  const [email, definirEmail] = useState('');
  const [cargo, definirCargo] = useState<CargoColaborador>('ESCRITOR');

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const endereco = email.trim();
    if (!endereco) return;
    void executar((signal) => adicionarColaborador(api, idLivro, endereco, cargo, signal), (colaboracao) => {
      definirEmail('');
      aoAdicionar(colaboracao);
    });
  }

  return (
    <form className="obra-form" onSubmit={enviar}>
      <fieldset disabled={emAndamento}>
        <legend>Adicionar colaborador</legend>
        <label>
          E-mail
          <input type="email" autoComplete="off" required maxLength={100} value={email}
            onChange={(evento) => definirEmail(evento.target.value)} />
        </label>
        <label>
          Papel inicial
          <select value={cargo} onChange={(evento) => definirCargo(evento.target.value as CargoColaborador)}>
            <option value="ESCRITOR">Escritor</option>
            <option value="REVISOR">Revisor</option>
          </select>
        </label>
        <div className="obra-acoes">
          <button type="submit" className="obra-primario">{emAndamento ? 'Adicionando…' : 'Adicionar'}</button>
        </div>
        {erro && <p role="alert">{erro}</p>}
      </fieldset>
    </form>
  );
}
