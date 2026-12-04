import { StatePanel } from '../../shared/components/StatePanel';
import { tipoDaAlteracao } from './apresentacaoPullRequest';
import type { AlteracaoCapitulo, VersaoDeCapitulo } from './pullRequests.api';

function classeBadgeTipo(tipo: string): string {
  const normalizado = tipo.toLowerCase();
  if (normalizado.includes('adicion')) return 'badge badge-success';
  if (normalizado.includes('remov') || normalizado.includes('exclu')) return 'badge badge-error';
  return 'badge badge-info';
}

function VersaoComparada({ nome, versao, variante }: {
  nome: string;
  versao: VersaoDeCapitulo | null;
  variante: 'before' | 'after';
}) {
  const classe = variante === 'before'
    ? 'diff-pane diff-pane-before'
    : 'diff-pane diff-pane-after';

  return (
    <div className={classe}>
      <h4 className="diff-pane-label">{nome}</h4>
      {versao ? (
        <>
          <p className="muted-text" style={{ fontSize: '0.85rem' }}>
            <strong>{versao.titulo}</strong> · Posição #{versao.ordem}
          </p>
          <p className="diff-pane-body">{versao.conteudo || 'Sem texto.'}</p>
        </>
      ) : (
        <p className="muted-text" style={{ fontStyle: 'italic', fontSize: '0.9rem' }}>
          Capítulo ausente nesta versão.
        </p>
      )}
    </div>
  );
}

export function ComparacaoCapitulos({ alteracoes }: { alteracoes: AlteracaoCapitulo[] }) {
  if (!alteracoes.length) {
    return (
      <StatePanel
        tipo="empty"
        compacto
        mensagem="Nenhuma alteração de capítulo nesta proposta."
      />
    );
  }

  return (
    <ol className="pr-list-stack" role="list">
      {alteracoes.map((alteracao) => {
        const { antes, depois, idCapitulo } = alteracao;
        const titulo = (depois ?? antes)?.titulo ?? 'Capítulo sem título';
        const tipo = tipoDaAlteracao(alteracao);

        return (
          <li className="diff-chapter-card" key={idCapitulo}>
            <div className="diff-chapter-head">
              <h3 className="diff-chapter-title">{titulo}</h3>
              <span className={classeBadgeTipo(tipo)}>{tipo}</span>
            </div>
            <div className="diff-columns">
              <VersaoComparada nome="Antes · versão base" versao={antes} variante="before" />
              <VersaoComparada nome="Depois · proposta" versao={depois} variante="after" />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
