import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { FormularioObra } from './FormularioObra';
import { atualizarObra } from './obras.api';
import type { Obra } from './obras.api';

export function ResumoObra({ obra, podeGerenciar, aoAtualizar }: {
  obra: Obra;
  podeGerenciar: boolean;
  aoAtualizar: (obra: Obra) => void;
}) {
  const { api } = useAuth();
  const [editando, definirEdicao] = useState(false);
  return (
    <section>
      <h2>Dados da obra</h2>
      {obra.descricao?.trim() ? <p className="obra-descricao">{obra.descricao}</p> : <p>Sem descrição.</p>}
      {podeGerenciar && (editando ? (
        <FormularioObra inicial={obra} salvar={(dados, signal) => atualizarObra(api, obra.idLivro, dados, signal)}
          aoCancelar={() => definirEdicao(false)} aoSalvar={(salva) => {
            aoAtualizar(salva);
            definirEdicao(false);
          }} />
      ) : <button type="button" onClick={() => definirEdicao(true)}>Editar dados da obra</button>)}
    </section>
  );
}
