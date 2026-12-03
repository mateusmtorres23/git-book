import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { trechoDaSelecao } from './regrasSugestao';
import type { CapituloProposto, DadosSugestao, TrechoSelecionado } from './sugestoes.api';

export function FormularioSugestao({ capitulos, enviando, aoCriar }: {
  capitulos: CapituloProposto[];
  enviando: boolean;
  aoCriar: (dados: DadosSugestao, limpar: () => void) => void;
}) {
  const [idCapitulo, definirCapitulo] = useState(capitulos[0]?.idCapitulo ?? '');
  const [trecho, definirTrecho] = useState<TrechoSelecionado | null>(null);
  const [categoria, definirCategoria] = useState('');
  const [sugerido, definirSugerido] = useState('');
  const [justificativa, definirJustificativa] = useState('');
  const [erro, definirErro] = useState(false);
  const texto = useRef<HTMLTextAreaElement>(null);
  const idInstrucoes = useId();
  const capitulo = capitulos.find((item) => item.idCapitulo === idCapitulo);
  if (!capitulo) return null;

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!trecho || !categoria.trim() || !sugerido.trim() || !justificativa.trim()) {
      definirErro(true);
      return;
    }
    definirErro(false);
    aoCriar({ ...trecho, idCapitulo, categoria: categoria.trim(),
      trechoSugerido: sugerido, justificativa: justificativa.trim() }, () => {
      definirTrecho(null);
      definirCategoria('');
      definirSugerido('');
      definirJustificativa('');
      texto.current?.setSelectionRange(0, 0);
    });
  }

  return (
    <form className="obra-form" onSubmit={enviar}>
      <fieldset disabled={enviando}>
        <legend>Nova sugestão</legend>
        <label>
          Capítulo
          <select value={idCapitulo} onChange={(evento) => {
            definirCapitulo(evento.target.value);
            definirTrecho(null);
          }}>
            {capitulos.map((item) => <option key={item.idCapitulo} value={item.idCapitulo}>{item.titulo}</option>)}
          </select>
        </label>
        <label>
          Texto proposto
          <textarea key={idCapitulo} ref={texto} readOnly value={capitulo.conteudo} rows={7}
            aria-describedby={idInstrucoes} onSelect={(evento) => {
              const { selectionStart, selectionEnd } = evento.currentTarget;
              definirTrecho(trechoDaSelecao(capitulo.conteudo, selectionStart, selectionEnd));
            }} />
        </label>
        <p id={idInstrucoes}>Selecione no texto o trecho que quer substituir.</p>
        {trecho && <p className="obra-descricao"><strong>Trecho selecionado</strong><br />{trecho.trechoOriginal}</p>}
        <label>
          Categoria
          <input value={categoria} required maxLength={50} onChange={(evento) => definirCategoria(evento.target.value)} />
        </label>
        <label>
          Texto sugerido
          <textarea value={sugerido} required rows={4} onChange={(evento) => definirSugerido(evento.target.value)} />
        </label>
        <label>
          Justificativa
          <textarea value={justificativa} required rows={3} onChange={(evento) => definirJustificativa(evento.target.value)} />
        </label>
        <button type="submit" className="obra-primario" disabled={!trecho}>
          Criar sugestão
        </button>
        {erro && <p role="alert">Selecione um trecho e preencha categoria, texto sugerido e justificativa.</p>}
      </fieldset>
    </form>
  );
}
