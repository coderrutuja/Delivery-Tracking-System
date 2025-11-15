import { useEffect } from 'react';

export default function Modal({ open, onClose, title, children, actions }) {
  useEffect(() => {
    function onKey(e){ if (e.key === 'Escape') onClose?.(); }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-lg mx-4 card p-6 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold" style={{color:'var(--color-warm-600)'}}>{title}</h3>
          <button onClick={onClose} className="rounded-full px-2 py-1 hover:bg-black/5">✕</button>
        </div>
        <div>{children}</div>
        {actions && (
          <div className="mt-5 flex items-center justify-end gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
