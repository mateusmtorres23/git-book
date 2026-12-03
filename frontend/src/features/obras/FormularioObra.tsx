import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import type { DadosObra, Obra } from './obras.api';

type Props = {
  inicial?: DadosObra;
  salvar: (dados: DadosObra, signal: AbortSignal) => Promise<Obra>;
  aoSalvar: (obra: Obra) => void;
  aoCancelar?: () => void;
};

export function FormularioObra({ inicial, salvar, aoSalvar, aoCancelar }: Props) {
  const [titulo, definirTitulo] = useState(inicial?.nomeLivro ?? '');
  const [descricao, definirDescricao] = useState(inicial?.descricao ?? '');
  const [erro, definirErro] = useState<{ mensagem: string; campo?: 'titulo' } | null>(null);
  const [enviando, definirEnviando] = useState(false);
  const envio = useRef<AbortController | null>(null);
  const campoTitulo = useRef<HTMLInputElement>(null);
  const idErro = useId();
  const tituloInvalido = erro?.campo === 'titulo';

  useEffect(() => () => envio.current?.abort(), []);
  useEffect(() => {
    if (erro?.campo === 'titulo') campoTitulo.current?.focus();
  }, [erro]);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (envio.current) return;

    const nomeLivro = titulo.trim();
    if (!nomeLivro || nomeLivro.length > 150) {
      definirErro({ mensagem: 'Informe um título de até 150 caracteres.', campo: 'titulo' });
      return;
    }

    const controlador = new AbortController();
    envio.current = controlador;
    definirEnviando(true);
    definirErro(null);
    try {
      const obra = await salvar({ nomeLivro, descricao: descricao.trim() ? descricao : null }, controlador.signal);
      if (!controlador.signal.aborted) aoSalvar(obra);
    } catch (falha) {
      if (!controlador.signal.aborted) {
        definirErro({ mensagem: falha instanceof ErroApi ? falha.message : 'Não foi possível salvar a obra.' });
      }
    } finally {
      envio.current = null;
      if (!controlador.signal.aborted) definirEnviando(false);
    }
  }

  return (
    <form className="obra-form" onSubmit={(evento) => void enviar(evento)}>
      <fieldset disabled={enviando}>
        <label>
          Título
          <input ref={campoTitulo} value={titulo} maxLength={150} required
            aria-invalid={tituloInvalido || undefined} aria-describedby={tituloInvalido ? idErro : undefined}
            onChange={(evento) => {
              definirTitulo(evento.target.value);
              if (tituloInvalido) definirErro(null);
            }} />
        </label>
        <label>
          Descrição (opcional)
          <textarea value={descricao} rows={5} onChange={(evento) => definirDescricao(evento.target.value)} />
        </label>
        <div className="obra-acoes">
          <button type="submit" className="obra-primario">
            {enviando ? 'Salvando…' : inicial ? 'Salvar alterações' : 'Criar obra'}
          </button>
          {aoCancelar && <button type="button" onClick={aoCancelar}>Cancelar</button>}
        </div>
      </fieldset>
      {erro && <p id={idErro} role="alert">{erro.mensagem}</p>}
    </form>
  );
}
