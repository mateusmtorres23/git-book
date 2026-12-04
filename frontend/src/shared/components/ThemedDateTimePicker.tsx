import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

type ThemedDateTimePickerProps = {
  id?: string;
  value: string; // Formato "YYYY-MM-DDTHH:mm"
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
};

type PosicaoCalendario = {
  top: number;
  left: number;
  abreAcima: boolean;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const MESES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const HORAS = Array.from({ length: 24 }, (_, i) => i);
const MINUTOS_BASE = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function decomporValor(valor: string): {
  ano: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valor);
  if (!match) return null;
  const ano = Number(match[1]);
  const mes = Number(match[2]) - 1;
  const dia = Number(match[3]);
  const hora = Number(match[4]);
  const minuto = Number(match[5]);
  if (Number.isNaN(ano) || mes < 0 || mes > 11 || dia < 1 || dia > 31) return null;
  return { ano, mes, dia, hora, minuto };
}

function comporValor(ano: number, mes: number, dia: number, hora: number, minuto: number): string {
  return `${ano}-${pad2(mes + 1)}-${pad2(dia)}T${pad2(hora)}:${pad2(minuto)}`;
}

function formatarExibicao(valor: string): string {
  const partes = decomporValor(valor);
  if (!partes) return 'Selecione data e hora';
  return `${pad2(partes.dia)}/${pad2(partes.mes + 1)}/${partes.ano} · ${pad2(partes.hora)}:${pad2(partes.minuto)}`;
}

type CelulaDia = {
  ano: number;
  mes: number;
  dia: number;
  mesAtual: boolean;
  chave: string;
};

function gerarGradeMes(ano: number, mes: number): CelulaDia[] {
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const diasMesAnterior = new Date(ano, mes, 0).getDate();

  const celulas: CelulaDia[] = [];

  for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
    const d = diasMesAnterior - i;
    const data = new Date(ano, mes - 1, d);
    celulas.push({
      ano: data.getFullYear(),
      mes: data.getMonth(),
      dia: data.getDate(),
      mesAtual: false,
      chave: `${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`,
    });
  }

  for (let d = 1; d <= diasNoMes; d++) {
    celulas.push({
      ano,
      mes,
      dia: d,
      mesAtual: true,
      chave: `${ano}-${mes}-${d}`,
    });
  }

  const restante = celulas.length % 7 === 0 ? 0 : 7 - (celulas.length % 7);
  for (let d = 1; d <= restante; d++) {
    const data = new Date(ano, mes + 1, d);
    celulas.push({
      ano: data.getFullYear(),
      mes: data.getMonth(),
      dia: data.getDate(),
      mesAtual: false,
      chave: `${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`,
    });
  }

  return celulas;
}

export function ThemedDateTimePicker({
  id,
  value,
  onChange,
  disabled = false,
  ariaLabel = 'Selecionar data e hora limite',
}: ThemedDateTimePickerProps) {
  const [aberto, definirAberto] = useState(false);
  const [posicao, definirPosicao] = useState<PosicaoCalendario | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const idPopover = useId();
  const reduceMotion = useReducedMotion();

  const hoje = useMemo(() => {
    const agora = new Date();
    return {
      ano: agora.getFullYear(),
      mes: agora.getMonth(),
      dia: agora.getDate(),
    };
  }, []);

  const partesAtuais = useMemo(() => decomporValor(value), [value]);

  const [mesExibido, definirMesExibido] = useState(() => ({
    ano: partesAtuais?.ano ?? hoje.ano,
    mes: partesAtuais?.mes ?? hoje.mes,
  }));

  const minutosDisponiveis = useMemo(() => {
    if (!partesAtuais || MINUTOS_BASE.includes(partesAtuais.minuto)) {
      return MINUTOS_BASE;
    }
    return [...MINUTOS_BASE, partesAtuais.minuto].sort((a, b) => a - b);
  }, [partesAtuais]);

  const celulas = useMemo(
    () => gerarGradeMes(mesExibido.ano, mesExibido.mes),
    [mesExibido.ano, mesExibido.mes],
  );

  const atualizarPosicao = useCallback(() => {
    const botao = triggerRef.current;
    if (!botao) return;
    const rect = botao.getBoundingClientRect();
    const margem = 10;
    const largura = Math.min(352, window.innerWidth - margem * 2);
    const alturaEstimada = 336;
    const espacoAbaixo = window.innerHeight - rect.bottom - margem;
    const espacoAcima = rect.top - margem;
    const abreAcima = espacoAbaixo < alturaEstimada && espacoAcima > espacoAbaixo;

    const leftIdeal = rect.right - largura;
    const left = Math.min(
      Math.max(margem, leftIdeal),
      Math.max(margem, window.innerWidth - largura - margem),
    );

    definirPosicao({
      top: abreAcima ? rect.top - 8 : rect.bottom + 8,
      left,
      abreAcima,
    });
  }, []);

  const abrir = useCallback(() => {
    if (disabled) return;
    const alvo = decomporValor(value);
    if (alvo) {
      definirMesExibido({ ano: alvo.ano, mes: alvo.mes });
    } else {
      definirMesExibido({ ano: hoje.ano, mes: hoje.mes });
    }
    atualizarPosicao();
    definirAberto(true);
  }, [disabled, value, hoje.ano, hoje.mes, atualizarPosicao]);

  const fechar = useCallback((focarTrigger = false) => {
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
      if (triggerRef.current?.contains(alvo) || popoverRef.current?.contains(alvo)) return;
      definirAberto(false);
    }

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        evento.stopPropagation();
        fechar(true);
      }
    }

    document.addEventListener('mousedown', aoClicarFora);
    window.addEventListener('keydown', aoTeclar, true);
    window.addEventListener('resize', atualizarPosicao);
    window.addEventListener('scroll', atualizarPosicao, true);

    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      window.removeEventListener('keydown', aoTeclar, true);
      window.removeEventListener('resize', atualizarPosicao);
      window.removeEventListener('scroll', atualizarPosicao, true);
    };
  }, [aberto, atualizarPosicao, fechar]);

  function mudarMes(delta: -1 | 1) {
    definirMesExibido((atual) => {
      const data = new Date(atual.ano, atual.mes + delta, 1);
      return { ano: data.getFullYear(), mes: data.getMonth() };
    });
  }

  function selecionarDia(celula: CelulaDia) {
    const hora = partesAtuais?.hora ?? 18;
    const minuto = partesAtuais?.minuto ?? 0;
    onChange(comporValor(celula.ano, celula.mes, celula.dia, hora, minuto));
    if (!celula.mesAtual) {
      definirMesExibido({ ano: celula.ano, mes: celula.mes });
    }
  }

  function selecionarHora(novaHora: number) {
    const base = partesAtuais ?? { ano: hoje.ano, mes: hoje.mes, dia: hoje.dia, hora: 18, minuto: 0 };
    onChange(comporValor(base.ano, base.mes, base.dia, novaHora, base.minuto));
  }

  function selecionarMinuto(novoMinuto: number) {
    const base = partesAtuais ?? { ano: hoje.ano, mes: hoje.mes, dia: hoje.dia, hora: 18, minuto: 0 };
    onChange(comporValor(base.ano, base.mes, base.dia, base.hora, novoMinuto));
  }

  function aplicarAtalhoDias(dias: number) {
    const futura = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
    const hora = partesAtuais?.hora ?? 18;
    const minuto = partesAtuais?.minuto ?? 0;
    const ano = futura.getFullYear();
    const mes = futura.getMonth();
    const dia = futura.getDate();
    definirMesExibido({ ano, mes });
    onChange(comporValor(ano, mes, dia, hora, minuto));
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-controls={aberto ? idPopover : undefined}
        aria-label={ariaLabel}
        className={aberto ? 'themed-select-trigger is-open' : 'themed-select-trigger'}
        disabled={disabled}
        onClick={() => (aberto ? fechar(false) : abrir())}
      >
        <span className={partesAtuais ? 'themed-select-value' : 'themed-select-placeholder'}>
          {formatarExibicao(value)}
        </span>
        <svg
          className="themed-datepicker-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M8 3V6.5M16 3V6.5M3.5 10H20.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {aberto && posicao && (
              <motion.div
                ref={popoverRef}
                id={idPopover}
                role="dialog"
                aria-label="Calendário e horário"
                className="themed-datepicker-popover"
                style={{
                  position: 'fixed',
                  top: posicao.abreAcima ? undefined : posicao.top,
                  bottom: posicao.abreAcima ? window.innerHeight - posicao.top : undefined,
                  left: posicao.left,
                  transformOrigin: posicao.abreAcima ? 'bottom right' : 'top right',
                }}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        transform: `translateY(${posicao.abreAcima ? 5 : -5}px) scale(0.97)`,
                      }
                }
                animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        transform: `translateY(${posicao.abreAcima ? 3 : -3}px) scale(0.98)`,
                      }
                }
                transition={{ duration: reduceMotion ? 0.01 : 0.15, ease: EASE_OUT }}
              >
                <div className="themed-datepicker-body">
                  {/* Calendário mensal */}
                  <div className="themed-datepicker-calendar">
                    <div className="themed-datepicker-nav">
                      <span className="themed-datepicker-month">
                        {MESES_PT[mesExibido.mes]} {mesExibido.ano}
                      </span>
                      <div className="themed-datepicker-nav-btns">
                        <button
                          type="button"
                          className="themed-datepicker-nav-btn"
                          aria-label="Mês anterior"
                          onClick={() => mudarMes(-1)}
                        >
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="themed-datepicker-nav-btn"
                          aria-label="Próximo mês"
                          onClick={() => mudarMes(1)}
                        >
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="themed-datepicker-weekdays" aria-hidden="true">
                      {DIAS_SEMANA.map((letra, idx) => (
                        <span key={idx}>{letra}</span>
                      ))}
                    </div>

                    <div className="themed-datepicker-grid">
                      {celulas.map((celula) => {
                        const ehSelecionado = Boolean(
                          partesAtuais &&
                            partesAtuais.ano === celula.ano &&
                            partesAtuais.mes === celula.mes &&
                            partesAtuais.dia === celula.dia,
                        );
                        const ehHoje =
                          hoje.ano === celula.ano &&
                          hoje.mes === celula.mes &&
                          hoje.dia === celula.dia;

                        return (
                          <button
                            key={celula.chave}
                            type="button"
                            className={[
                              'themed-datepicker-day',
                              !celula.mesAtual ? 'is-outside' : '',
                              ehHoje ? 'is-today' : '',
                              ehSelecionado ? 'is-selected' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            aria-pressed={ehSelecionado}
                            onClick={() => selecionarDia(celula)}
                          >
                            {celula.dia}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Colunas de Hora e Minuto */}
                  <div className="themed-datepicker-time" aria-label="Horário">
                    <div className="themed-datepicker-time-col">
                      <span className="themed-datepicker-time-label">Hora</span>
                      <div className="themed-datepicker-time-list">
                        {HORAS.map((h) => {
                          const ativo = partesAtuais?.hora === h;
                          return (
                            <button
                              key={h}
                              type="button"
                              className={ativo ? 'themed-datepicker-time-opt is-selected' : 'themed-datepicker-time-opt'}
                              aria-pressed={ativo}
                              onClick={() => selecionarHora(h)}
                            >
                              {pad2(h)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="themed-datepicker-time-col">
                      <span className="themed-datepicker-time-label">Min</span>
                      <div className="themed-datepicker-time-list">
                        {minutosDisponiveis.map((m) => {
                          const ativo = partesAtuais?.minuto === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              className={ativo ? 'themed-datepicker-time-opt is-selected' : 'themed-datepicker-time-opt'}
                              aria-pressed={ativo}
                              onClick={() => selecionarMinuto(m)}
                            >
                              {pad2(m)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="themed-datepicker-footer">
                  <div className="themed-datepicker-quick">
                    <button
                      type="button"
                      className="themed-datepicker-link"
                      onClick={() => aplicarAtalhoDias(0)}
                    >
                      Hoje
                    </button>
                    <button
                      type="button"
                      className="themed-datepicker-link"
                      onClick={() => aplicarAtalhoDias(7)}
                    >
                      +7 dias
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => fechar(true)}
                  >
                    Ok
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
