import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Truck, Route, History, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../context/authStore';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/vehicles', label: 'Vehicles', icon: Truck },
  { to: '/tracking', label: 'Live Tracking', icon: Route },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobile = false, open = false, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const base = "bg-white/60 backdrop-blur-xl ring-1 ring-black/5";
  if (mobile) {
    return (
      <aside className={`md:hidden fixed inset-y-0 left-0 z-50 w-72 transform transition-transform ${base} ${open? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl shadow-inner" style={{background:'radial-gradient(closest-side,var(--color-sun-500),#fff)'}} />
            <div>
              <p className="text-xs text-gray-500">Delivery</p>
              <p className="font-semibold tracking-tight" style={{color:'var(--color-warm-600)'}}>Tracker</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-black/5">✕</button>
        </div>
        <nav className="px-3 pb-3 space-y-1">
          {nav.map((n) => {
            const Icon = n.icon;
            return (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                onClick={onClose}
                className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)] ${isActive ? 'bg-[color:var(--color-sun-500)]/25 text-[color:var(--color-warm-700)]' : 'hover:bg-black/5 text-gray-700'}`}
              >
                <Icon size={18} />
                {n.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="mt-auto p-3">
          <button onClick={()=>{ onClose?.(); logout(); navigate('/login'); }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-black/5">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>
    );
  }
  return (
    <aside className={`hidden md:flex md:w-64 flex-col ${base}`}>
      <div className="px-4 py-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl shadow-inner" style={{background:'radial-gradient(closest-side,var(--color-sun-500),#fff)'}} />
          <div>
            <p className="text-xs text-gray-500">Delivery</p>
            <p className="font-semibold tracking-tight" style={{color:'var(--color-warm-600)'}}>Tracker</p>
          </div>
        </div>
      </div>
      <nav className="px-3 pb-3 space-y-1">
        {nav.map((n) => {
          const Icon = n.icon;
          return (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)] ${isActive ? 'bg-[color:var(--color-sun-500)]/25 text-[color:var(--color-warm-700)]' : 'hover:bg-black/5 text-gray-700'}`}
            >
              <Icon size={18} />
              {n.label}
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-auto p-3">
        <button onClick={()=>{ logout(); navigate('/login'); }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-black/5">
          <LogOut size={18} /> Logout
        </button>
      </div>
    </aside>
  );
}
