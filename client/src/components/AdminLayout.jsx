import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import AppBackdrop from './AppBackdrop.jsx';

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="relative min-h-screen grid md:grid-cols-[16rem_1fr]">
      <AppBackdrop />
      {/* Desktop sidebar */}
      <Sidebar />
      {/* Mobile sidebar drawer */}
      <Sidebar mobile open={mobileOpen} onClose={()=>setMobileOpen(false)} />
      {/* Scrim for mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={()=>setMobileOpen(false)} />
      )}
      <div className="flex min-h-screen flex-col">
        <Topbar onMenu={()=>setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl p-6 space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
