import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/authStore';
import StatCard from '../components/StatCard.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import Button from '../components/Button.jsx';
import { LayoutDashboard, Users as UsersIcon, Truck, Route, Activity } from 'lucide-react';
import api from '../lib/api';
import Modal from '../components/Modal.jsx';
import TextField from '../components/TextField.jsx';
import Toast from '../components/Toast.jsx';

export default function Dashboard() {
  const { admin, fetchMe } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uform, setUform] = useState({ name: '', email: '', password: '', role: 'driver' });
  const [uerror, setUerror] = useState('');
  const [newVehicleOpen, setNewVehicleOpen] = useState(false);
  const [vcreating, setVcreating] = useState(false);
  const [vform, setVform] = useState({ name: '', plate: '', type: 'van', assignee: '' });
  const [verror, setVerror] = useState('');
  const [assignLater, setAssignLater] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [userSearch, setUserSearch] = useState('');

  useEffect(() => {
    if (!admin) fetchMe();
  }, [admin, fetchMe]);

  async function load() {
    setLoading(true);
    try {
      const [v, u] = await Promise.all([
        api.get('/vehicles/with-last'),
        api.get('/users'),
      ]);
      setVehicles(v.data.vehicles || []);
      setUsers(u.data.users || []);
    } finally { setLoading(false); }
  }

  function pushToast(t){
    setToasts(ts => [...ts, { id: Date.now() + Math.random(), duration: 3000, ...t }]);
  }

  function isValidVehicleForm() {
    return vform.name.trim().length > 1 && vform.plate.trim().length > 3 && !!vform.type;
  }

  async function onCreateVehicle() {
    if (!isValidVehicleForm()) return;
    setVcreating(true); setVerror('');
    try {
      const payload = { name: vform.name.trim(), plate: vform.plate.trim(), type: vform.type };
      const { data } = await api.post('/vehicles', payload);
      if (vform.assignee && !assignLater) {
        try { await api.post(`/vehicles/${data.vehicle._id || data.vehicle.id}/assign`, { userId: vform.assignee }); } catch {}
      }
      setVehicles((prev)=> [data.vehicle, ...prev]);
      setNewVehicleOpen(false);
      setVform({ name: '', plate: '', type: 'van', assignee: '' });
      setAssignLater(false);
      pushToast({ type:'success', title:'Vehicle created', message: `${data.vehicle?.name || 'Vehicle'} added successfully.` });
    } catch (e) {
      setVerror(e?.response?.data?.message || 'Failed to create vehicle');
      pushToast({ type:'error', title:'Failed to create vehicle', message: e?.response?.data?.message });
    } finally {
      setVcreating(false);
    }
  }

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => {
    const total = vehicles.length;
    const active = vehicles.filter(v => v.derivedStatus === 'active').length;
    const maintenance = vehicles.filter(v => v.status === 'maintenance').length;
    const idle = Math.max(0, total - active - maintenance);
    return { total, users: users.length, active, idle, maintenance };
  }, [vehicles, users]);

  const topRecent = useMemo(() => {
    return [...vehicles]
      .sort((a,b)=>new Date(b.lastPing||0)-new Date(a.lastPing||0))
      .slice(0,5);
  }, [vehicles]);

  // Build a simple cumulative series over last 60 minutes (12 buckets * 5m)
  const series = useMemo(() => {
    const now = Date.now();
    const buckets = Array.from({length:12}, (_,i)=> (i+1)*5*60*1000); // 5m..60m
    return buckets.map(win => vehicles.filter(v => v.lastPing && (now - new Date(v.lastPing).getTime()) <= win).length);
  }, [vehicles]);

  function isValidUserForm() {
    const emailOk = /.+@.+\..+/.test(uform.email);
    return uform.name.trim().length > 1 && emailOk && (uform.password?.length >= 6);
  }

  async function onCreateUser() {
    if (!isValidUserForm()) return;
    setCreating(true); setUerror('');
    try {
      const payload = { name: uform.name.trim(), email: uform.email.trim(), password: uform.password, role: uform.role };
      const { data } = await api.post('/users', payload);
      setUsers((prev)=> [data.user, ...prev]);
      setNewUserOpen(false);
      setUform({ name: '', email: '', password: '', role: 'driver' });
      pushToast({ type: 'success', title: 'User created', message: `${data.user?.name || 'User'} added successfully.` });
    } catch (e) {
      setUerror(e?.response?.data?.message || 'Failed to create user');
      pushToast({ type:'error', title:'Failed to create user', message: e?.response?.data?.message });
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <SectionHeader icon={LayoutDashboard} title="Dashboard" subtitle="Overview of your fleet and operations" />
      <div className="grid md:grid-cols-3 gap-6 mt-6">
        <StatCard icon={Truck} label="Vehicles" value={counts.total} accent="#f7de4f" />
        <StatCard icon={UsersIcon} label="Users" value={counts.users} accent="#18b842" />
        <StatCard icon={Route} label="Active" value={counts.active} accent="#624828" />
      </div>

      <div className="card p-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold" style={{color:'var(--color-warm-600)'}}>Quick actions</h3>
            <p className="muted">Create resources and jump into tracking</p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={()=>setNewUserOpen(true)}>New user</Button>
            <Button variant="yellow" onClick={()=>setNewVehicleOpen(true)}>New vehicle</Button>
            <Button onClick={()=>location.assign('/tracking')}>Live tracking</Button>
          </div>
        </div>
      </div>

      {/* Compact Recent users list under Quick actions */}
      <div className="card p-6 mt-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold" style={{color:'var(--color-warm-600)'}}>Recent users</h3>
          <button className="text-sm text-[color:var(--color-success-700)] hover:underline" onClick={load}>Refresh</button>
        </div>
        <ul className="divide-y divide-black/5">
          {([...users].sort((a,b)=> new Date(b.createdAt||0)-new Date(a.createdAt||0)).slice(0,5)).map(u => (
            <li key={u._id || u.id} className="py-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-7 w-7 rounded-full flex items-center justify-center text-xs shadow-inner" style={{background:'radial-gradient(closest-side,#f7de4f,#fff)'}}>
                  {(u.name||'U').slice(0,1)}
                </div>
                <div>
                  <div className="text-sm font-medium">{u.name || '—'}</div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </div>
              </div>
              <div className="text-xs text-gray-500">{timeAgo(u.createdAt) || ''}</div>
            </li>
          ))}
          {!users.length && <li className="py-2 text-sm text-gray-500">No users yet</li>}
        </ul>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Fleet status donut */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-semibold" style={{color:'var(--color-warm-600)'}}>Fleet status</h3>
              <p className="muted">Active vs idle vs maintenance</p>
            </div>
            <Activity size={18} className="text-gray-400" />
          </div>
          <Donut active={counts.active} idle={counts.idle} maintenance={counts.maintenance} />
          <div className="mt-4 grid grid-cols-3 text-sm">
            <LegendDot color="#18b842" label="Active" value={counts.active} />
            <LegendDot color="#e5e7eb" label="Idle" value={counts.idle} />
            <LegendDot color="#624828" label="Maint." value={counts.maintenance} />
          </div>
        </div>

        {/* Recent vehicles */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold" style={{color:'var(--color-warm-600)'}}>Recent activity</h3>
            <button className="text-sm text-[color:var(--color-success-700)] hover:underline" onClick={load}>{loading? 'Refreshing...' : 'Refresh'}</button>
          </div>
          <ul className="space-y-3">
            {topRecent.map(v => (
              <li key={v._id || v.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{background: v.derivedStatus==='active'? '#18b842' : v.status==='maintenance'? '#624828' : '#e5e7eb'}}></span>
                  <div>
                    <div className="font-medium text-sm">{v.name} <span className="muted">· {v.plate}</span></div>
                    <div className="text-xs text-gray-500">{timeAgo(v.lastPing)}</div>
                  </div>
                </div>
                <button className="text-sm text-[color:var(--color-success-700)] hover:underline" onClick={()=>location.assign(`/tracking`)}>Track</button>
              </li>
            ))}
            {!topRecent.length && <li className="muted">No recent pings</li>}
          </ul>
        </div>

        {/* Active trend sparkline */}
        <div className="card p-6">
          <h3 className="font-semibold mb-3" style={{color:'var(--color-warm-600)'}}>Active trend (last hour)</h3>
          <Sparkline data={series} color="#18b842" />
          <p className="muted mt-2">Cumulative vehicles with a ping in the last N minutes.</p>
        </div>
      </div>

      <Modal open={newUserOpen} onClose={()=>setNewUserOpen(false)} title="Create new user" actions={(
        <>
          <Button variant="yellow" onClick={()=>setNewUserOpen(false)}>Cancel</Button>
          <Button onClick={onCreateUser} disabled={!isValidUserForm() || creating}>{creating ? 'Creating...' : 'Create user'}</Button>
        </>
      )}>
        {uerror && <p className="text-sm text-red-600 mb-2">{uerror}</p>}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <TextField label="Name" value={uform.name} onChange={(e)=>setUform(f=>({...f, name: e.target.value}))} required placeholder="Jane Doe" />
            <p className="text-xs text-gray-500 mt-1">Full name as it should appear on assignments.</p>
            {uform.name.trim().length<=1 && <p className="text-xs text-red-600 mt-1">Name must be at least 2 characters.</p>}
          </div>
          <div>
            <TextField label="Email" value={uform.email} onChange={(e)=>setUform(f=>({...f, email: e.target.value}))} required placeholder="jane@company.com" />
            <p className="text-xs text-gray-500 mt-1">We'll use this for login and notifications.</p>
            {!/.+@.+\..+/.test(uform.email) && uform.email && <p className="text-xs text-red-600 mt-1">Enter a valid email address.</p>}
          </div>
          <div>
            <TextField label="Password" type="password" value={uform.password} onChange={(e)=>setUform(f=>({...f, password: e.target.value}))} required placeholder="••••••••" />
            <p className="text-xs text-gray-500 mt-1">Minimum 6 characters.</p>
            {(uform.password?.length||0) < 6 && uform.password && <p className="text-xs text-red-600 mt-1">Password too short.</p>}
          </div>
          <div>
            <label className="block text-sm mb-1">Role</label>
            <select className="input" value={uform.role} onChange={(e)=>setUform(f=>({...f, role: e.target.value}))}>
              <option value="driver">Driver</option>
              <option value="dispatcher">Dispatcher</option>
              <option value="admin">Admin</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">Drivers appear in assignment lists for vehicles.</p>
          </div>
        </div>
      </Modal>

      <Modal open={newVehicleOpen} onClose={()=>setNewVehicleOpen(false)} title="Create new vehicle" actions={(
        <>
          <Button variant="yellow" onClick={()=>setNewVehicleOpen(false)}>Cancel</Button>
          <Button onClick={onCreateVehicle} disabled={!isValidVehicleForm() || vcreating}>{vcreating ? 'Creating...' : 'Create vehicle'}</Button>
          <Button onClick={()=>{ setAssignLater(true); onCreateVehicle(); }} disabled={!isValidVehicleForm() || vcreating}>Create & assign later</Button>
        </>
      )}>
        {verror && <p className="text-sm text-red-600 mb-2">{verror}</p>}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <TextField label="Name" value={vform.name} onChange={(e)=>setVform(f=>({...f, name: e.target.value}))} required placeholder="Van 1" />
            {vform.name.trim().length<=1 && vform.name && <p className="text-xs text-red-600 mt-1">Name must be at least 2 characters.</p>}
          </div>
          <div>
            <TextField label="Plate" value={vform.plate} onChange={(e)=>setVform(f=>({...f, plate: e.target.value}))} required placeholder="AB12-1234" />
            {vform.plate.trim().length<=3 && vform.plate && <p className="text-xs text-red-600 mt-1">Plate must be at least 4 characters.</p>}
          </div>
          <div>
            <label className="block text-sm mb-1">Type</label>
            <select className="input" value={vform.type} onChange={(e)=>setVform(f=>({...f, type: e.target.value}))}>
              <option value="van">Van</option>
              <option value="truck">Truck</option>
              <option value="bike">Bike</option>
              <option value="car">Car</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Assign to user</label>
            <select className="input" value={vform.assignee} onChange={(e)=>setVform(f=>({...f, assignee: e.target.value}))}>
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id || u.id} value={u._id || u.id}>{u.name} · {u.email}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">You can change assignment later from Vehicles.</p>
            <div className="mt-2 flex items-center gap-2">
              <input id="assignLater" type="checkbox" className="h-4 w-4" checked={assignLater} onChange={(e)=>setAssignLater(e.target.checked)} />
              <label htmlFor="assignLater" className="text-sm text-gray-600">Create & assign later</label>
            </div>
          </div>
        </div>
      </Modal>

      <Toast toasts={toasts} onDismiss={(id)=>setToasts(ts=>ts.filter(t=>t.id!==id))} />
    </>
  );
}

function timeAgo(date) {
  if (!date) return 'No ping';
  const s = Math.floor((Date.now() - new Date(date).getTime())/1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s/60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m/60); return `${h}h ago`;
}

function LegendDot({ color, label, value }){
  return (
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full" style={{background: color}}></span>
      <span className="text-gray-600">{label}</span>
      <span className="ml-auto font-semibold" style={{color:'var(--color-warm-600)'}}>{value}</span>
    </div>
  );
}

function Donut({ active=0, idle=0, maintenance=0 }){
  const total = Math.max(1, active+idle+maintenance);
  const r = 48; const c = 2*Math.PI*r;
  const seg = [
    { v: active/total, color: '#18b842' },
    { v: idle/total, color: '#e5e7eb' },
    { v: maintenance/total, color: '#624828' },
  ];
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <g transform="translate(70,70) rotate(-90)">
          {seg.map((s,i)=>{
            const len = c*s.v; const dash = `${len} ${c-len}`;
            const circle = (
              <circle key={i} r={r} cx={0} cy={0} fill="transparent" stroke={s.color} strokeWidth={14} strokeDasharray={dash} strokeDashoffset={offset} strokeLinecap="round" />
            );
            offset -= len; return circle;
          })}
        </g>
        <text x="70" y="74" textAnchor="middle" fontSize="22" fontWeight="800" fill="#624828">{active}</text>
        <text x="70" y="95" textAnchor="middle" fontSize="11" fill="#6b7280">active</text>
      </svg>
      <div>
        <div className="text-2xl font-extrabold" style={{color:'var(--color-warm-600)'}}>{active+idle+maintenance}</div>
        <div className="muted">Total vehicles</div>
      </div>
    </div>
  );
}

function Sparkline({ data=[], color="#18b842" }){
  const w = 260; const h = 72; const pad = 6;
  const max = Math.max(1, ...data);
  const step = (w - pad*2) / Math.max(1, data.length-1);
  const pts = data.map((v,i)=>{
    const x = pad + i*step; const y = h - pad - (v/max)*(h - pad*2);
    return [x,y];
  });
  const d = pts.reduce((acc,[x,y],i)=> acc + (i?` L ${x} ${y}`:`M ${x} ${y}`), '');
  return (
    <svg width={w} height={h} className="w-full">
      <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
      {pts.map(([x,y],i)=> <circle key={i} cx={x} cy={y} r={1.5} fill={color} />)}
    </svg>
  );
}
