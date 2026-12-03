import type { Sugestao } from './sugestoes.api';

export function ListaSugestoes({ sugestoes, podeRetirar, desabilitado, aoRetirar }: {
  sugestoes: Sugestao[];
  podeRetirar: (sugestao: Sugestao) => boolean;
  desabilitado: boolean;
  aoRetirar: (idSugestao: string) => void;
}) {
  if (!sugestoes.length) return <p role="status">Nenhuma sugestão nesta proposta.</p>;

  return (
    <ul className="pr-lista" role="list">
      {sugestoes.map((sugestao) => (
        <li key={sugestao.idSugestao} className="pr-item">
          <div className="obra-acoes">
            <h4>{sugestao.categoria}</h4>
            <span className="pr-situacao">{sugestao.status === 'PENDENTE' ? 'Pendente' : 'Retirada'}</span>
          </div>
          <dl className="pr-metadados">
            <dt>Capítulo</dt><dd><code>{sugestao.idCapitulo}</code></dd>
            <dt>Autor</dt><dd><code>{sugestao.idUsuario}</code></dd>
            {sugestao.idUsuarioRetirada && <>
              <dt>Retirada por</dt><dd><code>{sugestao.idUsuarioRetirada}</code></dd>
            </>}
          </dl>
          <div className="pr-comparacao">
            <div className="pr-versao">
              <h5>Trecho original</h5>
              <p className="obra-descricao">{sugestao.trechoOriginal}</p>
            </div>
            <div className="pr-versao">
              <h5>Texto sugerido</h5>
              <p className="obra-descricao">{sugestao.trechoSugerido}</p>
            </div>
          </div>
          <p className="obra-descricao"><strong>Justificativa</strong><br />{sugestao.justificativa}</p>
          {podeRetirar(sugestao) && (
            <button type="button" disabled={desabilitado}
              aria-label={`Retirar sugestão ${sugestao.categoria} do usuário ${sugestao.idUsuario}`}
              onClick={() => aoRetirar(sugestao.idSugestao)}>
              Retirar sugestão
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
