import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

type PageTransitionProps = {
  children: ReactNode;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function PageTransition({ children }: PageTransitionProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="page-transition-shell"
      initial={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, transform: 'translateY(10px)', filter: 'blur(2px)' }
      }
      animate={{
        opacity: 1,
        transform: 'translateY(0px)',
        filter: 'blur(0px)',
        transition: {
          duration: reduceMotion ? 0.01 : 0.24,
          ease: EASE_OUT,
        },
        transitionEnd: {
          transform: 'none',
          filter: 'none',
        },
      }}
      exit={
        reduceMotion
          ? { opacity: 0, transition: { duration: 0.01 } }
          : {
              opacity: 0,
              transform: 'translateY(-6px)',
              filter: 'blur(2px)',
              transition: {
                duration: 0.15,
                ease: EASE_OUT,
              },
            }
      }
    >
      {children}
    </motion.div>
  );
}
