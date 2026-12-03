import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';

type Props = {
  idLivro: string;
  branchInicial: string | null;
  aoNavegar: (caminho: string) => void;
};

export function HistoryPage({ idLivro, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);

  return (
    <BookAreaLayout idLivro={idLivro} abaAtiva="history" contexto={contexto} aoNavegar={aoNavegar}>
      <section className="panel">
        <h1 className="page-title">Histórico de Versões</h1>
        <p className="muted-text">
          Área do histórico pronta na navegação. Implementação completa na Fase 3.
        </p>
      </section>
    </BookAreaLayout>
  );
}
