import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';
import { rotaEditor } from '../../../app/routes';

type Props = {
  idLivro: string;
  branchOrigem: string | null;
  aoNavegar: (caminho: string) => void;
};

export function MergesPlaceholderPage({ idLivro, branchOrigem, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);

  return (
    <BookAreaLayout idLivro={idLivro} abaAtiva="merges" contexto={contexto} aoNavegar={aoNavegar}>
      <section className="panel">
        <h1 className="page-title">Pull Requests (Integração — Colega 1)</h1>
        <p className="muted-text">
          Esta rota é o ponto de integração combinado para a tela de Pull Requests do Colega 1.
        </p>
        {branchOrigem && (
          <div className="alert alert-info" role="status">
            Branch de origem encaminhada pelo editor: <code>{branchOrigem}</code>
          </div>
        )}
        <div className="actions-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => aoNavegar(rotaEditor(idLivro, branchOrigem))}
          >
            Voltar ao Editor
          </button>
        </div>
      </section>
    </BookAreaLayout>
  );
}
