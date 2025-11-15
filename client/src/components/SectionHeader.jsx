import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export default function SectionHeader({ icon: Icon, title, subtitle }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const tl = gsap.timeline();
    tl.fromTo(ref.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' })
      .fromTo(ref.current.querySelector('.accent'), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, '<');
  }, []);
  return (
    <div ref={ref} className="relative">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="h-9 w-9 rounded-lg flex items-center justify-center shadow-inner" style={{background:'radial-gradient(closest-side,var(--color-sun-500),#fff)'}}>
            <Icon size={18} color="#624828" />
          </div>
        )}
        <div>
          <h2 className="text-xl font-semibold tracking-tight" style={{color:'var(--color-warm-600)'}}>{title}</h2>
          {subtitle && <p className="muted -mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="accent origin-left absolute -bottom-2 left-0 h-1 w-24 rounded-full" style={{background:'linear-gradient(90deg, var(--color-sun-500), transparent)'}} />
    </div>
  );
}
