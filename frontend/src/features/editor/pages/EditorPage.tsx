import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';

type Props = {
  idLivro: string;
  branchInicial: string | null;
  aoNavegar: (caminho: string) => void;
};

export function EditorPage({ idLivro, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);

  return (
    <BookAreaLayout idLivro={idLivro} abaAtiva="editor" contexto={contexto} aoNavegar={aoNavegar}>
      <section className="panel">
        <h1 className="page-title">Editor de Capítulos e Branches</h1>
        <p className="muted-text">
          Área do editor pronta na navegação. Implementação completa na Fase 2.
        </p>
      </section>
    </BookAreaLayout>
  );
}
