import { tipoDaAlteracao } from './apresentacaoPullRequest';
import type { AlteracaoCapitulo, VersaoDeCapitulo } from './pullRequests.api';

function VersaoComparada({ nome, versao }: { nome: string; versao: VersaoDeCapitulo | null }) {
  return (
    <div className="pr-versao">
      <h5>{nome}</h5>
      {versao ? (
        <>
          <p><strong>{versao.titulo}</strong> · Posição {versao.ordem}</p>
          <p className="obra-descricao">{versao.conteudo || 'Sem texto.'}</p>
        </>
      ) : <p>Capítulo ausente nesta versão.</p>}
    </div>
  );
}

export function ComparacaoCapitulos({ alteracoes }: { alteracoes: AlteracaoCapitulo[] }) {
  if (!alteracoes.length) return <p role="status">Nenhuma alteração de capítulo nesta proposta.</p>;

  return (
    <ol className="pr-lista" role="list">
      {alteracoes.map((alteracao) => {
        const { antes, depois, idCapitulo } = alteracao;
        const titulo = (depois ?? antes)?.titulo;
        return (
          <li className="pr-item" key={idCapitulo}>
            <div className="obra-acoes">
              <h4>{titulo}</h4>
              <span className="pr-situacao">{tipoDaAlteracao(alteracao)}</span>
            </div>
            <div className="pr-comparacao">
              <VersaoComparada nome="Antes · versão base" versao={antes} />
              <VersaoComparada nome="Depois · proposta" versao={depois} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
