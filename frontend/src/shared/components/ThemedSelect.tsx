import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export type ThemedSelectOption<T extends string = string> = {
  value: T;
  label: string;
  hint?: string;
  disabled?: boolean;
};

type ThemedSelectProps<T extends string = string> = {
  id?: string;
  value: T;
  options: ThemedSelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  compact?: boolean;
};

type PosicaoMenu = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  abreAcima: boolean;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function ThemedSelect<T extends string = string>({
  id,
  value,
  options,
  onChange,
  placeholder = 'Selecione…',
  disabled = false,
  className,
  ariaLabel,
  compact = false,
}: ThemedSelectProps<T>) {
  const [aberto, definirAberto] = useState(false);
  const [indiceAtivo, definirIndiceAtivo] = useState(-1);
  const [posicao, definirPosicao] = useState<PosicaoMenu | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const idLista = useId();
  const reduceMotion = useReducedMotion();

  const selecionado = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const atualizarPosicao = useCallback(() => {
    const botao = triggerRef.current;
    if (!botao) return;
    const rect = botao.getBoundingClientRect();
    const margem = 8;
    const espacoAbaixo = window.innerHeight - rect.bottom - margem;
    const espacoAcima = rect.top - margem;
    const abreAcima = espacoAbaixo < 210 && espacoAcima > espacoAbaixo;
    const larguraDesejada = Math.max(rect.width, 168);
    const larguraMax = Math.max(140, window.innerWidth - margem * 2);
    const width = Math.min(larguraDesejada, larguraMax);
    const left = Math.min(
      Math.max(margem, rect.left),
      Math.max(margem, window.innerWidth - width - margem),
    );
    const maxHeight = Math.max(
      120,
      Math.min(280, (abreAcima ? espacoAcima : espacoAbaixo) - 8),
    );

    definirPosicao({
      top: abreAcima ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      maxHeight,
      abreAcima,
    });
  }, []);

  const abrirMenu = useCallback(() => {
    if (disabled || options.length === 0) return;
    const idxAtual = options.findIndex((o) => o.value === value && !o.disabled);
    const primeiroValido = options.findIndex((o) => !o.disabled);
    definirIndiceAtivo(idxAtual >= 0 ? idxAtual : primeiroValido);
    atualizarPosicao();
    definirAberto(true);
  }, [disabled, options, value, atualizarPosicao]);

  const fecharMenu = useCallback((focarTrigger = false) => {
    definirAberto(false);
    if (focarTrigger) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  useLayoutEffect(() => {
    if (!aberto) return;
    atualizarPosicao();
  }, [aberto, atualizarPosicao]);

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      const alvo = evento.target as Node;
      if (triggerRef.current?.contains(alvo) || menuRef.current?.contains(alvo)) {
        return;
      }
      definirAberto(false);
    }

    function aoTeclarGlobal(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        evento.stopPropagation();
        fecharMenu(true);
      }
    }

    function aoReposicionar() {
      atualizarPosicao();
    }

    document.addEventListener('mousedown', aoClicarFora);
    window.addEventListener('keydown', aoTeclarGlobal, true);
    window.addEventListener('resize', aoReposicionar);
    window.addEventListener('scroll', aoReposicionar, true);

    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      window.removeEventListener('keydown', aoTeclarGlobal, true);
      window.removeEventListener('resize', aoReposicionar);
      window.removeEventListener('scroll', aoReposicionar, true);
    };
  }, [aberto, atualizarPosicao, fecharMenu]);

  useEffect(() => {
    if (!aberto || indiceAtivo < 0) return;
    const item = menuRef.current?.querySelector<HTMLElement>(`[data-option-index="${indiceAtivo}"]`);
    item?.scrollIntoView({ block: 'nearest' });
  }, [aberto, indiceAtivo]);

  function moverAtivo(delta: 1 | -1) {
    if (options.length === 0) return;
    let proximo = indiceAtivo;
    for (let passos = 0; passos < options.length; passos++) {
      proximo = (proximo + delta + options.length) % options.length;
      if (!options[proximo]?.disabled) {
        definirIndiceAtivo(proximo);
        return;
      }
    }
  }

  function selecionarOpcao(opcao: ThemedSelectOption<T>) {
    if (opcao.disabled) return;
    onChange(opcao.value);
    fecharMenu(true);
  }

  function aoTeclarNoTrigger(evento: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        if (!aberto) {
          abrirMenu();
        } else {
          moverAtivo(1);
        }
        break;
      case 'ArrowUp':
        evento.preventDefault();
        if (!aberto) {
          abrirMenu();
        } else {
          moverAtivo(-1);
        }
        break;
      case 'Home':
        if (aberto) {
          evento.preventDefault();
          const primeiro = options.findIndex((o) => !o.disabled);
          if (primeiro >= 0) definirIndiceAtivo(primeiro);
        }
        break;
      case 'End':
        if (aberto) {
          evento.preventDefault();
          for (let i = options.length - 1; i >= 0; i--) {
            if (!options[i]?.disabled) {
              definirIndiceAtivo(i);
              break;
            }
          }
        }
        break;
      case 'Enter':
      case ' ':
        evento.preventDefault();
        if (!aberto) {
          abrirMenu();
        } else if (indiceAtivo >= 0 && options[indiceAtivo]) {
          selecionarOpcao(options[indiceAtivo]);
        }
        break;
      case 'Tab':
        if (aberto) definirAberto(false);
        break;
    }
  }

  const classesTrigger = [
    'themed-select-trigger',
    compact ? 'themed-select-compact' : '',
    aberto ? 'is-open' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={aberto ? idLista : undefined}
        aria-label={ariaLabel}
        className={classesTrigger}
        disabled={disabled}
        onClick={() => (aberto ? fecharMenu(false) : abrirMenu())}
        onKeyDown={aoTeclarNoTrigger}
      >
        <span className={selecionado ? 'themed-select-value' : 'themed-select-placeholder'}>
          {selecionado ? selecionado.label : placeholder}
        </span>
        {selecionado?.hint && (
          <span className="themed-select-trigger-hint">{selecionado.hint}</span>
        )}
        <svg
          className={aberto ? 'themed-select-chevron is-open' : 'themed-select-chevron'}
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6L8 10L12 6"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {aberto && posicao && (
              <motion.div
                ref={menuRef}
                id={idLista}
                role="listbox"
                aria-label={ariaLabel}
                className="themed-select-menu"
                style={{
                  position: 'fixed',
                  top: posicao.abreAcima ? undefined : posicao.top,
                  bottom: posicao.abreAcima ? window.innerHeight - posicao.top : undefined,
                  left: posicao.left,
                  width: posicao.width,
                  maxHeight: posicao.maxHeight,
                  transformOrigin: posicao.abreAcima ? 'bottom center' : 'top center',
                }}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        transform: `translateY(${posicao.abreAcima ? 4 : -4}px) scale(0.97)`,
                      }
                }
                animate={{
                  opacity: 1,
                  transform: 'translateY(0px) scale(1)',
                }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        transform: `translateY(${posicao.abreAcima ? 3 : -3}px) scale(0.98)`,
                      }
                }
                transition={{ duration: reduceMotion ? 0.01 : 0.14, ease: EASE_OUT }}
              >
                {options.map((opcao, idx) => {
                  const estaSelecionado = opcao.value === value;
                  const estaAtivo = idx === indiceAtivo;
                  return (
                    <button
                      key={opcao.value}
                      type="button"
                      role="option"
                      data-option-index={idx}
                      aria-selected={estaSelecionado}
                      disabled={opcao.disabled}
                      className={[
                        'themed-select-option',
                        estaSelecionado ? 'is-selected' : '',
                        estaAtivo ? 'is-highlighted' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onMouseEnter={() => {
                        if (!opcao.disabled) definirIndiceAtivo(idx);
                      }}
                      onMouseDown={(e) => {
                        // Evita perder foco antes da seleção
                        e.preventDefault();
                      }}
                      onClick={() => selecionarOpcao(opcao)}
                    >
                      <span className="themed-select-option-main">
                        <span className="themed-select-option-label">{opcao.label}</span>
                        {opcao.hint && (
                          <span className="themed-select-option-hint">{opcao.hint}</span>
                        )}
                      </span>
                      {estaSelecionado && (
                        <svg
                          className="themed-select-check"
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 5"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
