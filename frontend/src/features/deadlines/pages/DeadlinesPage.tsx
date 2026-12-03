import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';

type Props = {
  idLivro: string;
  aoNavegar: (caminho: string) => void;
};

export function DeadlinesPage({ idLivro, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);

  return (
    <BookAreaLayout idLivro={idLivro} abaAtiva="deadlines" contexto={contexto} aoNavegar={aoNavegar}>
      <section className="panel">
        <h1 className="page-title">Prazos e Entregas</h1>
        <p className="muted-text">
          Área de prazos pronta na navegação. Implementação completa na Fase 4.
        </p>
      </section>
    </BookAreaLayout>
  );
}
