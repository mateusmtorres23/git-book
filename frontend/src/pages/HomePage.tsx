import type { MouseEventHandler } from 'react';
import { caminhoNovaObra } from '../app/rotas';
import { CatalogoObras } from '../features/obras/CatalogoObras';

type HomePageProps = {
  aoAbrirObra: MouseEventHandler<HTMLAnchorElement>;
};

export function HomePage({ aoAbrirObra }: HomePageProps) {
  return (
    <div className="shelf-page-layout">
      <header className="page-header">
        <div>
          <h1 className="page-title">Minhas obras</h1>
          <p className="muted-text">
            Sua estante de livros versionados. Abra uma obra para escrever, revisar ou acompanhar entregas.
          </p>
        </div>
        <a className="btn btn-primary" href={caminhoNovaObra} onClick={aoAbrirObra}>
          + Nova obra
        </a>
      </header>

      <div className="shelf-git-divider" aria-hidden="true">
        <span className="shelf-git-divider-line" />
        <svg className="shelf-git-divider-svg" width="136" height="24" viewBox="0 0 136 24" fill="none">
          <line x1="2" y1="16" x2="134" y2="16" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M32 16 C42 16 45 6 57 6 H81 C93 6 96 16 106 16" stroke="var(--color-primary)" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="14" cy="16" r="2.6" fill="currentColor" fillOpacity="0.35" />
          <circle cx="32" cy="16" r="3" fill="var(--color-bg)" stroke="var(--color-primary)" strokeWidth="1.7" />
          <circle cx="60" cy="6" r="2.8" fill="var(--color-primary)" />
          <circle cx="78" cy="6" r="2.8" fill="var(--color-bg)" stroke="var(--color-primary)" strokeWidth="1.7" />
          <circle cx="106" cy="16" r="3.2" fill="var(--color-primary)" />
          <circle cx="122" cy="16" r="2.2" fill="currentColor" fillOpacity="0.35" />
        </svg>
        <span className="shelf-git-divider-line" />
      </div>

      <CatalogoObras aoAbrirObra={aoAbrirObra} />
    </div>
  );
}
