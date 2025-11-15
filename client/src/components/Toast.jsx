import { useEffect } from 'react';

export default function Toast({ toasts = [], onDismiss }) {
  useEffect(() => {
    const timers = toasts.map(t => setTimeout(() => onDismiss?.(t.id), t.duration || 3000));
    return () => timers.forEach(clearTimeout);
  }, [toasts, onDismiss]);

  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] space-y-3">
      {toasts.map(t => (
        <div key={t.id} className={`card px-4 py-3 flex items-start gap-3 ${t.type==='error' ? 'ring-red-200/60' : 'ring-emerald-200/60'}`}>
          <div className={`h-2 w-2 mt-2 rounded-full ${t.type==='error' ? 'bg-red-500' : 'bg-emerald-500'}`} />
          <div>
            <p className="font-medium" style={{color:'var(--color-warm-600)'}}>{t.title}</p>
            {t.message && <p className="text-sm text-gray-600 mt-0.5">{t.message}</p>}
          </div>
          <button className="ml-4 text-sm text-gray-500 hover:underline" onClick={() => onDismiss?.(t.id)}>Dismiss</button>
        </div>
      ))}
    </div>
  );
}
