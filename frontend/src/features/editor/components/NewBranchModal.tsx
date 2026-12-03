import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { extrairMensagemErro } from '../../../shared/api/http';

type Props = {
  aberto: boolean;
  aoFechar: () => void;
  aoCriar: (nome: string) => Promise<void>;
};

export function NewBranchModal({ aberto, aoFechar, aoCriar }: Props) {
  const [nome, definirNome] = useState('');
  const [enviando, definirEnviando] = useState(false);
  const [erro, definirErro] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;
    definirNome('');
    definirErro(null);
    inputRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !enviando) {
        aoFechar();
      }
    }

    window.addEventListener('keydown', aoPressionarTecla);
    return () => window.removeEventListener('keydown', aoPressionarTecla);
  }, [aberto, enviando, aoFechar]);

  if (!aberto) return null;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();

    if (!limpo) {
      definirErro('Informe um nome para a nova branch.');
      inputRef.current?.focus();
      return;
    }

    if (limpo.toLowerCase() === 'main') {
      definirErro('O nome "main" é reservado para a versão oficial.');
      inputRef.current?.focus();
      return;
    }

    if (limpo.length > 100) {
      definirErro('O nome da branch deve ter no máximo 100 caracteres.');
      inputRef.current?.focus();
      return;
    }

    definirEnviando(true);
    definirErro(null);
    try {
      await aoCriar(limpo);
      aoFechar();
    } catch (falha: unknown) {
      definirErro(extrairMensagemErro(falha, 'Não foi possível criar a branch.'));
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-nova-branch"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) aoFechar();
      }}
    >
      <div className="modal-card">
        <h2 id="titulo-nova-branch" className="card-title">Criar branch de trabalho</h2>
        <p className="muted-text">
          A nova branch nasce a partir da versão atual da <code>main</code>, isolando suas edições até a aprovação de um Pull Request.
        </p>

        <form className="modal-form" onSubmit={(e) => void enviar(e)} noValidate>
          <div className="field">
            <label htmlFor="nova-branch-nome">Nome da branch</label>
            <input
              ref={inputRef}
              id="nova-branch-nome"
              className="input"
              type="text"
              maxLength={100}
              placeholder="ex: writer/capitulo-2"
              value={nome}
              onChange={(e) => definirNome(e.target.value)}
              disabled={enviando}
              required
            />
          </div>

          {erro && (
            <div className="alert alert-error" role="alert">
              {erro}
            </div>
          )}

          <div className="actions-row modal-actions">
            <button type="button" className="btn btn-secondary" onClick={aoFechar} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={enviando}>
              {enviando ? 'Criando…' : 'Criar branch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
