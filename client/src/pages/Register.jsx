import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authStore';
import { gsap } from 'gsap';
import deliverySvg from '../assets/images/undraw_deliveries_qutl.svg';
import Button from '../components/Button.jsx';
import TextField from '../components/TextField.jsx';
import BackdropWaves from '../components/BackdropWaves.jsx';

export default function Register() {
  const navigate = useNavigate();
  const { register, token, loading, error } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const artRef = useRef(null);

  const isValid = name.trim() && email.trim() && password.trim();

  useEffect(() => {
    if (token) navigate('/');
  }, [token, navigate]);

  useEffect(() => {
    if (artRef.current) {
      gsap.fromTo(
        artRef.current,
        { y: 10, opacity: 0.9 },
        { y: -10, opacity: 1, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' }
      );
    }
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;
    const ok = await register(name, email, password);
    if (ok) navigate('/');
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4">
      <BackdropWaves />
      <div className="w-full max-w-4xl card p-0 overflow-hidden">
        <div className="grid md:grid-cols-2">
          <div className="hidden md:flex items-center justify-center bg-[color:var(--color-sun-500)]/20">
            <img ref={artRef} src={deliverySvg} alt="Delivery" className="w-3/4 max-w-md" />
          </div>
          <div className="p-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-center mb-2" style={{color: 'var(--color-warm-600)'}}>Admin Registration</h1>
            <p className="text-center muted mb-6">Create your admin account</p>
            <form onSubmit={onSubmit} className="space-y-4">
              <TextField label="Name" value={name} onChange={(e)=>setName(e.target.value)} required placeholder="Enter your name" />
              <TextField label="Email" value={email} onChange={(e)=>setEmail(e.target.value)} required placeholder="you@company.com" />
              <TextField label="Password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e)=>setPassword(e.target.value)} required showToggle placeholder="••••••••" />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={!isValid || loading} className="w-full">
                {loading ? 'Creating account...' : 'Create account'}
              </Button>
            </form>
            <p className="muted mt-4 text-center">
              Already have an account? <Link className="underline" to="/login" style={{color: 'var(--color-primary-600)'}}>Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
