// Lista com entrada em sequência e saída animada, usando Motion (motion/react).
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

type Item = { id: string; label: string };

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const child = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

export default function RevealList({ items }: { items: Item[] }) {
  const reduce = useReducedMotion();

  // Com reduced-motion, mostra o conteúdo final sem movimento
  if (reduce) {
    return (
      <ul>
        {items.map((i) => (
          <li key={i.id}>{i.label}</li>
        ))}
      </ul>
    );
  }

  return (
    <motion.ul variants={container} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
      <AnimatePresence>
        {items.map((i) => (
          <motion.li
            key={i.id}
            variants={child}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            layout
          >
            {i.label}
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
