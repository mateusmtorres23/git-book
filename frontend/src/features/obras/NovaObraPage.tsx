import type { MouseEventHandler } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { FormularioObra } from './FormularioObra';
import { criarObra } from './obras.api';

export function NovaObraPage({ seguirLink, aoCriar }: {
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoCriar: (idLivro: string) => void;
}) {
  const { api } = useAuth();
  return (
    <main className="obra-pagina">
      <a href="/" onClick={seguirLink}>Minhas obras</a>
      <h1>Nova obra</h1>
      <FormularioObra salvar={(dados, signal) => criarObra(api, dados, signal)}
        aoSalvar={(obra) => aoCriar(obra.idLivro)} />
    </main>
  );
}
