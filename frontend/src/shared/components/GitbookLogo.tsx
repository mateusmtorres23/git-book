type GitbookMarkProps = {
  size?: number;
  className?: string;
  invert?: boolean;
};

/**
 * Símbolo autoral do Gitbook: livro aberto abrigando um grafo Git claro
 * (linha vertical "main" com dois nós e ramificação de branch bem destacada).
 * Usa `currentColor` para herdar fielmente os tokens da paleta Warm Cream & Bordô.
 */
export function GitbookMark({ size = 28, className, invert = false }: GitbookMarkProps) {
  const nodeFill = invert
    ? 'var(--color-primary, #4D0909)'
    : 'var(--color-surface, #FAF5EA)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className ? `brand-mark ${className}` : 'brand-mark'}
    >
      {/* Silhueta aberta do livro */}
      <path
        d="M12 5.75C9.6 4.4 6.5 4.25 3.6 5.1C3.2 5.22 2.9 5.58 2.9 6V17.6C2.9 18.18 3.45 18.6 4.02 18.45C6.8 17.7 9.75 17.95 12 19.35C14.25 17.95 17.2 17.7 19.98 18.45C20.55 18.6 21.1 18.18 21.1 17.6V6C21.1 5.58 20.8 5.22 20.4 5.1C17.5 4.25 14.4 4.4 12 5.75Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Linha sutil de dobra da lombada no topo e na base */}
      <path
        d="M12 5.75V7.15M12 18.1V19.35"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Grafo Git em destaque no centro do livro: main + branch */}
      <path
        d="M10.1 10.2V15.25"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <path
        d="M10.1 15.1C10.1 12.65 12.45 12.45 14.55 11.3"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      {/* Nó superior da main (anel vazado) */}
      <circle
        cx="10.1"
        cy="8.55"
        r="1.85"
        fill={nodeFill}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      {/* Nó base da ramificação (ponto sólido) */}
      <circle cx="10.1" cy="15.8" r="1.95" fill="currentColor" />
      {/* Nó da branch na página direita (anel vazado) */}
      <circle
        cx="16.2"
        cy="10.35"
        r="1.95"
        fill={nodeFill}
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

type GitbookLogoProps = {
  size?: number;
  invert?: boolean;
};

export function GitbookLogo({ size = 28, invert = false }: GitbookLogoProps) {
  return (
    <span className="brand-lockup">
      <GitbookMark size={size} invert={invert} />
      <span className="brand-wordmark">Gitbook</span>
    </span>
  );
}
