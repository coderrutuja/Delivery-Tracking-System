import { useAuth } from '../context/authStore';
import { Bell, Search, Menu } from 'lucide-react';

export default function Topbar({ onMenu }) {
  const { admin } = useAuth();
  return (
    <header className="sticky top-0 z-10 bg-white/60 backdrop-blur-xl ring-1 ring-black/5">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button className="md:hidden rounded-full p-2 hover:bg-black/5" onClick={onMenu} aria-label="Open menu">
            <Menu size={18} />
          </button>
          <div className="hidden md:block text-sm text-gray-500">Welcome</div>
          <div className="font-semibold tracking-tight" style={{color:'var(--color-warm-600)'}}>{admin?.name}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 rounded-full px-3 py-1.5 bg-white/70 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
            <Search size={16} className="text-gray-500" />
            <input placeholder="Search" className="bg-transparent outline-none text-sm placeholder:text-gray-400" />
          </div>
          <button className="rounded-full p-2 hover:bg-black/5 transition">
            <Bell size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
