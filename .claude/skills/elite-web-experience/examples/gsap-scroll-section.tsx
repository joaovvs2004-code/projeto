// Seção com revelação em sequência de cards e reduced-motion.
// Requer: gsap, @gsap/react.
import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

type Feature = { title: string; text: string };

export default function FeatureGrid({ items }: { items: Feature[] }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.feature-card', {
          opacity: 0,
          y: 40,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.1,
          scrollTrigger: {
            trigger: root.current,
            start: 'top 75%',
            once: true, // anima só na primeira vez
          },
        });
      });
      // Com reduced-motion, nada é ocultado: o conteúdo já está visível.
      // useGSAP reverte as animações ao desmontar, então não é preciso cleanup manual.
    },
    { scope: root }
  );

  return (
    <section ref={root} aria-labelledby="features-title">
      <h2 id="features-title">Por que escolher</h2>
      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
        {items.map((item) => (
          <article key={item.title} className="feature-card">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
