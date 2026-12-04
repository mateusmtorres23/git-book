import type { MouseEventHandler } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { FormularioObra } from './FormularioObra';
import { criarObra } from './obras.api';

export function NovaObraPage({ seguirLink, aoNavegar, aoCriar }: {
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoNavegar: (destino: string) => void;
  aoCriar: (idLivro: string) => void;
}) {
  const { api } = useAuth();

  return (
    <>
      <a href="/" className="back-link-inline" onClick={seguirLink}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Voltar para Minhas obras</span>
      </a>

      <header className="page-header">
        <div>
          <h1 className="page-title">Criar nova obra</h1>
          <p className="muted-text">
            Você será o Gestor desta obra e poderá criar branches, definir prazos e convidar escritores e revisores.
          </p>
        </div>
      </header>

      <section className="panel narrow-form-panel">
        <FormularioObra
          salvar={(dados, signal) => criarObra(api, dados, signal)}
          aoSalvar={(obra) => aoCriar(obra.idLivro)}
          aoCancelar={() => aoNavegar('/')}
        />
      </section>
    </>
  );
}
