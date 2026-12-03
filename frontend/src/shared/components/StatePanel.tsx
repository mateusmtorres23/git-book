import type { ReactNode } from 'react';

type StatePanelProps = {
  tipo: 'loading' | 'empty' | 'error';
  titulo?: string;
  mensagem: string;
  acao?: ReactNode;
  compacto?: boolean;
};

export function StatePanel({
  tipo,
  titulo,
  mensagem,
  acao,
  compacto = false,
}: StatePanelProps) {
  const classeBase = compacto ? 'state-panel state-panel-compact' : 'panel state-panel';

  return (
    <section
      className={`${classeBase} state-panel-${tipo}`}
      role={tipo === 'error' ? 'alert' : 'status'}
      aria-live={tipo === 'error' ? 'assertive' : 'polite'}
    >
      <div className="state-panel-icon" aria-hidden="true">
        {tipo === 'loading' && <span className="state-spinner" />}
        {tipo === 'empty' && (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 6.2C9.8 4.9 6.7 4.75 3.8 5.6A1 1 0 0 0 3 6.55V17.4A1 1 0 0 0 4.05 18.35C6.8 17.6 9.8 17.85 12 19.2C14.2 17.85 17.2 17.6 19.95 18.35A1 1 0 0 0 21 17.4V6.55A1 1 0 0 0 20.2 5.6C17.3 4.75 14.2 4.9 12 6.2Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M12 6.2V19.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        )}
        {tipo === 'error' && (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3.75L20.5 18.75A1.2 1.2 0 0 1 19.45 20.5H4.55A1.2 1.2 0 0 1 3.5 18.75L12 3.75Z"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M12 9.5V13.75" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="12" cy="16.8" r="1.05" fill="currentColor" />
          </svg>
        )}
      </div>

      <div className="state-panel-copy">
        {titulo && <h2 className="state-panel-title">{titulo}</h2>}
        <p className={tipo === 'error' ? 'state-panel-message state-panel-message-error' : 'state-panel-message'}>
          {mensagem}
        </p>
      </div>

      {acao && <div className="actions-row state-panel-actions">{acao}</div>}
    </section>
  );
}
