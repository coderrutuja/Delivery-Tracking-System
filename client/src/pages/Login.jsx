import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authStore';
import { gsap } from 'gsap';
import deliverySvg from '../assets/images/undraw_on-the-way_zwi3.svg';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import TextField from '../components/TextField.jsx';
import BackdropWaves from '../components/BackdropWaves.jsx';
import { LockKeyhole, Mail } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const { login, token, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const artRef = useRef(null);

  const isValid = email.trim() && password.trim();

  useEffect(() => {
    if (token) navigate('/');
  }, [token, navigate]);

  useEffect(() => {
    if (artRef.current) {
      gsap.fromTo(
        artRef.current,
        { y: 12, opacity: 0.8 },
        { y: -12, opacity: 1, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' }
      );
    }
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;
    const ok = await login(email, password);
    if (ok) navigate('/');
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4">
      <BackdropWaves />
      <div className="w-full max-w-4xl p-0 overflow-hidden">
        <div className="grid md:grid-cols-2 card">
          <div className="hidden md:flex items-center justify-center bg-[color:var(--color-sun-500)]/20">
            <img ref={artRef} src={deliverySvg} alt="Delivery" className="w-3/4 max-w-md" />
          </div>
          <div className="p-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-center mb-2" style={{color: 'var(--color-warm-600)'}}>User Login</h1>
            <p className="text-center muted mb-6">Access your dashboard</p>
            <form onSubmit={onSubmit} className="space-y-4">
              <TextField label="Email" value={email} onChange={(e)=>setEmail(e.target.value)} required placeholder="you@company.com" className="" />
              <TextField label="Password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e)=>setPassword(e.target.value)} required showToggle placeholder="••••••••" />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={!isValid || loading} className="w-full">
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
            <p className="muted mt-4 text-center">
              No account? <Link className="underline" to="/register" style={{color: 'var(--color-primary-600)'}}>Register</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
