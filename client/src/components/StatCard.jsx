import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

export default function StatCard({ icon: Icon, label, value = 0, accent = '#4bfa6e' }) {
  const cardRef = useRef(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(cardRef.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' });
  }, []);

  useEffect(() => {
    let raf; let start;
    const from = 0; const to = Number(value) || 0; const dur = 600;
    function tick(ts) {
      if (!start) start = ts;
      const p = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div ref={cardRef} className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-4xl font-extrabold tracking-tight" style={{color:'var(--color-warm-600)'}}>{display}</p>
        </div>
        {Icon && (
          <div className="h-12 w-12 rounded-xl flex items-center justify-center shadow-inner" style={{background:`radial-gradient(closest-side, ${accent}, #fff)`}}>
            <Icon size={22} color="#624828" />
          </div>
        )}
      </div>
    </div>
  );
}
