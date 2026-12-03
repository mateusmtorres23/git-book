import { useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ThemedSelect } from '../../shared/components/ThemedSelect';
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
  const idSelect = useId();
  const idTexto = useId();
  const idInstrucoes = useId();
  const idCategoria = useId();
  const idSugerido = useId();
  const idJustificativa = useId();

  const opcoesCapitulos = useMemo(
    () => capitulos.map((item) => ({ value: item.idCapitulo, label: item.titulo })),
    [capitulos],
  );

  const capitulo = capitulos.find((item) => item.idCapitulo === idCapitulo);
  if (!capitulo) return null;

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!trecho || !categoria.trim() || !sugerido.trim() || !justificativa.trim()) {
      definirErro(true);
      return;
    }
    definirErro(false);
    aoCriar({
      ...trecho,
      idCapitulo,
      categoria: categoria.trim(),
      trechoSugerido: sugerido,
      justificativa: justificativa.trim(),
    }, () => {
      definirTrecho(null);
      definirCategoria('');
      definirSugerido('');
      definirJustificativa('');
      texto.current?.setSelectionRange(0, 0);
    });
  }

  return (
    <form
      className="editorial-form"
      style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}
      onSubmit={enviar}
      noValidate
    >
      <fieldset disabled={enviando}>
        <h3 className="section-title">Registrar nova sugestão</h3>

        <div className="field">
          <label htmlFor={idSelect}>Capítulo</label>
          <ThemedSelect
            id={idSelect}
            value={idCapitulo}
            options={opcoesCapitulos}
            onChange={(novoId) => {
              definirCapitulo(novoId);
              definirTrecho(null);
            }}
            disabled={enviando}
            ariaLabel="Capítulo para sugestão"
          />
        </div>

        <div className="field">
          <label htmlFor={idTexto}>Texto proposto (selecione o trecho desejado)</label>
          <textarea
            id={idTexto}
            key={idCapitulo}
            ref={texto}
            className="textarea"
            readOnly
            value={capitulo.conteudo}
            rows={7}
            aria-describedby={idInstrucoes}
            onSelect={(evento) => {
              const { selectionStart, selectionEnd } = evento.currentTarget;
              definirTrecho(trechoDaSelecao(capitulo.conteudo, selectionStart, selectionEnd));
            }}
          />
          <span id={idInstrucoes} className="muted-text" style={{ fontSize: '0.84rem' }}>
            Arraste o cursor sobre o texto acima para marcar exatamente o trecho que deseja ajustar.
          </span>
        </div>

        {trecho && (
          <div>
            <p className="diff-pane-label" style={{ marginBottom: '0.3rem' }}>Trecho selecionado</p>
            <p className="suggestion-quote-box suggestion-quote-original">{trecho.trechoOriginal}</p>
          </div>
        )}

        <div className="field">
          <label htmlFor={idCategoria}>Categoria</label>
          <input
            id={idCategoria}
            className="input"
            value={categoria}
            required
            maxLength={50}
            placeholder="Ex.: Clareza, Revisão gramatical, Continuidade"
            onChange={(evento) => definirCategoria(evento.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={idSugerido}>Texto sugerido</label>
          <textarea
            id={idSugerido}
            className="textarea"
            value={sugerido}
            required
            rows={4}
            placeholder="Digite a redação alternativa proposta para o trecho…"
            onChange={(evento) => definirSugerido(evento.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={idJustificativa}>Justificativa</label>
          <textarea
            id={idJustificativa}
            className="textarea"
            value={justificativa}
            required
            rows={3}
            placeholder="Explique brevemente o motivo da sugestão…"
            onChange={(evento) => definirJustificativa(evento.target.value)}
          />
        </div>

        {erro && (
          <div className="alert alert-error" role="alert">
            Selecione um trecho no texto proposto e preencha categoria, texto sugerido e justificativa.
          </div>
        )}

        <div className="actions-row">
          <button type="submit" className="btn btn-primary" disabled={!trecho || enviando}>
            {enviando ? 'Criando sugestão…' : 'Criar sugestão'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
