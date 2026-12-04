import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutacao } from '../../api/useMutacao';
import { ThemedSelect } from '../../shared/components/ThemedSelect';
import { useAuth } from '../auth/AuthProvider';
import type { CargoColaborador, Colaboracao } from '../obras/obras.api';
import { adicionarColaborador } from './colaboracoes.api';

export function AdicionarColaborador({ idLivro, aoAdicionar }: {
  idLivro: string;
  aoAdicionar: (colaboracao: Colaboracao, emailInformado: string) => void;
}) {
  const { api } = useAuth();
  const { executar, erro, emAndamento } = useMutacao('Não foi possível atualizar os colaboradores.');
  const [email, definirEmail] = useState('');
  const [cargo, definirCargo] = useState<CargoColaborador>('ESCRITOR');
  const idEmail = useId();
  const idCargo = useId();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const endereco = email.trim();
    if (!endereco) return;
    void executar((signal) => adicionarColaborador(api, idLivro, endereco, cargo, signal), (colaboracao) => {
      definirEmail('');
      aoAdicionar(colaboracao, endereco);
    });
  }

  return (
    <section className="panel" aria-labelledby="titulo-adicionar-colab">
      <div>
        <h2 id="titulo-adicionar-colab" className="section-title">Convidar colaborador</h2>
        <p className="muted-text">
          Informe o e-mail de uma conta já cadastrada no Gitbook e escolha o papel inicial na obra.
        </p>
      </div>

      <form className="editorial-form" onSubmit={enviar}>
        <fieldset disabled={emAndamento}>
          <div className="collab-invite-grid">
            <div className="field">
              <label htmlFor={idEmail}>E-mail do usuário</label>
              <input
                id={idEmail}
                className="input"
                type="email"
                autoComplete="off"
                placeholder="nome@exemplo.com"
                required
                maxLength={100}
                value={email}
                onChange={(evento) => definirEmail(evento.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor={idCargo}>Papel inicial</label>
              <ThemedSelect
                id={idCargo}
                value={cargo}
                options={[
                  { value: 'ESCRITOR', label: 'Escritor' },
                  { value: 'REVISOR', label: 'Revisor' },
                ]}
                onChange={definirCargo}
                disabled={emAndamento}
                ariaLabel="Papel inicial do colaborador"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={emAndamento || !email.trim()}>
              {emAndamento ? 'Adicionando…' : '+ Adicionar'}
            </button>
          </div>

          {erro && (
            <div className="alert alert-error" role="alert">
              {erro}
            </div>
          )}
        </fieldset>
      </form>
    </section>
  );
}
