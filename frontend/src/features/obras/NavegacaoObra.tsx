import type { MouseEventHandler } from 'react';
import { caminhoObra } from '../../app/rotas';
import type { RotaObra, SecaoObra } from '../../app/rotas';

const titulos: Record<RotaObra['secao'], string> = {
  obra: 'Visão geral',
  editor: 'Editor',
  historico: 'Histórico',
  colaboradores: 'Colaboradores',
  'pull-requests': 'Pull requests',
  novoPullRequest: 'Abrir pull request',
};

const secoes: SecaoObra[] = ['editor', 'historico', 'pull-requests', 'colaboradores'];

export function NavegacaoObra({ rota, podeGerenciar, seguirLink }: {
  rota: RotaObra;
  podeGerenciar: boolean;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
}) {
  const { idLivro, secao } = rota;
  return (
    <nav className="obra-acoes" aria-label="Seções da obra">
      <a href={caminhoObra(idLivro)} onClick={seguirLink}
        aria-current={secao === 'obra' ? 'page' : undefined}>{titulos.obra}</a>
      {secoes.filter((item) => item !== 'colaboradores' || podeGerenciar).map((item) => (
        <a key={item} href={caminhoObra(idLivro, item)} onClick={seguirLink}
          aria-current={secao === item ? 'page' : undefined}>{titulos[item]}</a>
      ))}
    </nav>
  );
}

export function SecaoEmPreparacao({ secao, podeGerenciar }: {
  secao: Exclude<RotaObra['secao'], 'obra'>;
  podeGerenciar: boolean;
}) {
  if (secao === 'colaboradores' && !podeGerenciar) {
    return <p role="alert">A gestão de colaboradores é restrita ao dono da obra.</p>;
  }

  return (
    <section>
      <h2>{titulos[secao]}</h2>
      <p>Esta seção ainda está em desenvolvimento.</p>
    </section>
  );
}
