import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

// Intervalos decrescentes (não-uniformes) para evitar efeito metrônomo
const STAGGER_DELAYS = [0, 0.042, 0.076, 0.104, 0.126, 0.144];

export function atrasoEscalonado(indice: number): number {
  if (indice < 0) return 0;
  return STAGGER_DELAYS[Math.min(indice, STAGGER_DELAYS.length - 1)];
}

export function FadeSwitch({
  chave,
  className,
  children,
}: {
  chave: string;
  className?: string;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={chave}
        className={className}
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(5px)' }}
        animate={{
          opacity: 1,
          transform: 'translateY(0px)',
          transition: { duration: reduceMotion ? 0.01 : 0.18, ease: EASE_OUT },
        }}
        exit={
          reduceMotion
            ? { opacity: 0, transition: { duration: 0.01 } }
            : {
                opacity: 0,
                transform: 'translateY(-3px)',
                transition: { duration: 0.1, ease: EASE_OUT },
              }
        }
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function StaggerCard({
  indice,
  className,
  as = 'li',
  children,
}: {
  indice: number;
  className?: string;
  as?: 'li' | 'article';
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const Component = as === 'article' ? motion.article : motion.li;

  return (
    <Component
      className={className}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px)' }}
      animate={{
        opacity: 1,
        transform: 'translateY(0px)',
        transition: {
          duration: reduceMotion ? 0.01 : 0.24,
          delay: reduceMotion ? 0 : atrasoEscalonado(indice),
          ease: EASE_OUT,
        },
      }}
    >
      {children}
    </Component>
  );
}
