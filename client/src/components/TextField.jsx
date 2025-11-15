import { useId, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Eye, EyeOff } from 'lucide-react';

export default function TextField({
  label,
  type = 'text',
  value,
  onChange,
  required = false,
  placeholder,
  showToggle = false,
  className = '',
}) {
  const id = useId();
  const wrapRef = useRef(null);
  const [show, setShow] = useState(false);

  function onFocus() {
    if (!wrapRef.current) return;
    gsap.to(wrapRef.current, { duration: 0.2, y: -1, boxShadow: '0 0 0 4px rgba(75,250,110,0.15)', ease: 'power1.out' });
  }
  function onBlur() {
    if (!wrapRef.current) return;
    gsap.to(wrapRef.current, { duration: 0.2, y: 0, boxShadow: 'inset 0 1px 0 0 rgba(0,0,0,0.02)' });
  }

  const isPassword = type === 'password';

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium" style={{color: 'var(--color-warm-600)'}}>
          {label}
        </label>
      )}
      <div ref={wrapRef} className={`mt-1 relative ${className}`}>
        <input
          id={id}
          type={isPassword && showToggle ? (show ? 'text' : 'password') : type}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
          placeholder={placeholder}
          className={`input ${isPassword && showToggle ? 'pr-12' : ''}`}
        />
        {isPassword && showToggle && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-800 p-1 rounded hover:bg-gray-100"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}
