import { forwardRef, useRef } from 'react';
import { gsap } from 'gsap';

const Button = forwardRef(function Button({
  children,
  disabled,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}, ref) {
  const localRef = useRef(null);
  const nodeRef = ref || localRef;

  const baseClasses = 'inline-flex items-center justify-center gap-2 rounded-full h-9 px-3 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variants = {
    primary: 'bg-[color:var(--color-warm-700)] text-white shadow-[0_1px_0_rgba(0,0,0,0.08)] hover:brightness-105 focus:ring-[color:var(--color-warm-700)] disabled:opacity-50',
    yellow: 'bg-[color:var(--color-sun-500)] text-[color:var(--color-warm-700)] shadow-[0_1px_0_rgba(0,0,0,0.06)] hover:brightness-105 focus:ring-[color:var(--color-sun-500)] disabled:opacity-50',
    outline: 'bg-white/80 text-[color:var(--color-warm-700)] ring-1 ring-black/10 hover:bg-white focus:ring-black/20 disabled:opacity-50',
    ghost: 'bg-transparent text-[color:var(--color-warm-700)] hover:bg-black/5 disabled:opacity-50',
  };
  const base = `${baseClasses} ${variants[variant] || variants.primary}`;

  function onEnter() {
    if (disabled) return;
    if (!nodeRef.current) return;
    gsap.to(nodeRef.current, { duration: 0.2, y: -1, scale: 1.02, ease: 'power1.out' });
  }
  function onLeave() {
    if (!nodeRef.current) return;
    gsap.to(nodeRef.current, { duration: 0.2, y: 0, scale: 1, ease: 'power1.out' });
  }

  return (
    <button
      ref={nodeRef}
      type={type}
      disabled={disabled}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`${base} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
