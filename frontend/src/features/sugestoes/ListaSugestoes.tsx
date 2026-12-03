import { StatePanel } from '../../shared/components/StatePanel';
import type { Sugestao } from './sugestoes.api';

export function ListaSugestoes({ sugestoes, obterNomeUsuario, podeRetirar, desabilitado, aoRetirar }: {
  sugestoes: Sugestao[];
  obterNomeUsuario: (idUsuario: string | null | undefined) => string;
  podeRetirar: (sugestao: Sugestao) => boolean;
  desabilitado: boolean;
  aoRetirar: (idSugestao: string) => void;
}) {
  if (!sugestoes.length) {
    return (
      <StatePanel
        tipo="empty"
        compacto
        mensagem="Nenhuma sugestão registrada nesta proposta."
      />
    );
  }

  return (
    <ul className="pr-list-stack" role="list">
      {sugestoes.map((sugestao) => {
        const pendente = sugestao.status === 'PENDENTE';
        const nomeAutor = obterNomeUsuario(sugestao.idUsuario);
        const nomeRetirada = sugestao.idUsuarioRetirada
          ? obterNomeUsuario(sugestao.idUsuarioRetirada)
          : null;

        return (
          <li
            key={sugestao.idSugestao}
            className={pendente ? 'suggestion-card' : 'suggestion-card suggestion-card-withdrawn'}
          >
            <div className="card-head">
              <div className="actions-row">
                <h3 className="section-title">{sugestao.categoria}</h3>
                <span className={pendente ? 'badge badge-warning' : 'badge badge-info'}>
                  {pendente ? 'Pendente' : 'Retirada'}
                </span>
              </div>
              {podeRetirar(sugestao) && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={desabilitado}
                  aria-label={`Retirar sugestão ${sugestao.categoria} de ${nomeAutor}`}
                  onClick={() => aoRetirar(sugestao.idSugestao)}
                >
                  Retirar sugestão
                </button>
              )}
            </div>

            <dl className="pr-meta-grid">
              <div className="pr-meta-cell">
                <dt>Autor da sugestão</dt>
                <dd>{nomeAutor}</dd>
              </div>
              <div className="pr-meta-cell">
                <dt>Capítulo</dt>
                <dd><code>{sugestao.idCapitulo.slice(0, 8)}</code></dd>
              </div>
              {nomeRetirada && (
                <div className="pr-meta-cell">
                  <dt>Retirada por</dt>
                  <dd>{nomeRetirada}</dd>
                </div>
              )}
            </dl>

            <div className="diff-columns">
              <div className="diff-pane">
                <h4 className="diff-pane-label">Trecho original</h4>
                <p className="suggestion-quote-box suggestion-quote-original">
                  {sugestao.trechoOriginal}
                </p>
              </div>
              <div className="diff-pane">
                <h4 className="diff-pane-label">Texto sugerido</h4>
                <p className="suggestion-quote-box suggestion-quote-proposed">
                  {sugestao.trechoSugerido}
                </p>
              </div>
            </div>

            <div>
              <h4 className="diff-pane-label" style={{ marginBottom: '0.3rem' }}>Justificativa</h4>
              <p className="overview-synopsis" style={{ fontSize: '0.94rem' }}>
                {sugestao.justificativa}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
