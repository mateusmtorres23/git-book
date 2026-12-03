import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

type ModalDialogProps = {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  subtitulo?: ReactNode;
  bloqueado?: boolean;
  largo?: boolean;
  children: ReactNode;
};

export function ModalDialog({
  aberto,
  aoFechar,
  titulo,
  subtitulo,
  bloqueado = false,
  largo = false,
  children,
}: ModalDialogProps) {
  const reduceMotion = useReducedMotion();
  const idTitulo = useId();

  useEffect(() => {
    if (!aberto) return;

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !bloqueado) {
        aoFechar();
      }
    }

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', aoPressionarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [aberto, bloqueado, aoFechar]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {aberto && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0.01 : 0.18, ease: EASE_OUT }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !bloqueado) {
              aoFechar();
            }
          }}
        >
          <motion.div
            className={largo ? 'modal-card modal-card-wide' : 'modal-card'}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'translateY(8px) scale(0.96)' }
            }
            animate={{
              opacity: 1,
              transform: 'translateY(0px) scale(1)',
              transitionEnd: { transform: 'none' },
            }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'translateY(6px) scale(0.97)' }
            }
            transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT }}
          >
            <div className="modal-header">
              <div>
                <h2 id={idTitulo} className="card-title">{titulo}</h2>
                {subtitulo && <p className="muted-text modal-subtitle">{subtitulo}</p>}
              </div>
              <button
                type="button"
                className="icon-btn modal-close-btn"
                aria-label="Fechar janela"
                onClick={aoFechar}
                disabled={bloqueado}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

type ConfirmModalProps = {
  aberto: boolean;
  titulo: string;
  descricao?: ReactNode;
  children?: ReactNode;
  textoConfirmar: string;
  textoProcessando?: string;
  textoCancelar?: string;
  variante?: 'primary' | 'danger';
  processando?: boolean;
  desabilitarConfirmar?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
};

export function ConfirmModal({
  aberto,
  titulo,
  descricao,
  children,
  textoConfirmar,
  textoProcessando,
  textoCancelar = 'Cancelar',
  variante = 'primary',
  processando = false,
  desabilitarConfirmar = false,
  aoConfirmar,
  aoCancelar,
}: ConfirmModalProps) {
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto || children) return;
    const id = window.requestAnimationFrame(() => cancelarRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [aberto, children]);

  return (
    <ModalDialog
      aberto={aberto}
      aoFechar={aoCancelar}
      titulo={titulo}
      bloqueado={processando}
    >
      {descricao && <p className="muted-text">{descricao}</p>}
      {children}
      <div className="actions-row modal-actions">
        <button
          ref={cancelarRef}
          type="button"
          className="btn btn-secondary"
          onClick={aoCancelar}
          disabled={processando}
        >
          {textoCancelar}
        </button>
        <button
          type="button"
          className={variante === 'danger' ? 'btn btn-danger' : 'btn btn-primary'}
          onClick={aoConfirmar}
          disabled={processando || desabilitarConfirmar}
        >
          {processando ? (textoProcessando ?? 'Processando…') : textoConfirmar}
        </button>
      </div>
    </ModalDialog>
  );
}
