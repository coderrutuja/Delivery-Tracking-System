import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import Button from '../components/Button.jsx';
import TextField from '../components/TextField.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import Toast from '../components/Toast.jsx';
import Modal from '../components/Modal.jsx';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [toasts, setToasts] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const pages = Math.max(1, Math.ceil(total / limit));
  const [selected, setSelected] = useState(new Set());
  const [sort, setSort] = useState('-createdAt');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [confirmFn, setConfirmFn] = useState(()=>()=>{});
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '' });
  const [inviteLink, setInviteLink] = useState('');
  const [inviting, setInviting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importStats, setImportStats] = useState({ ok: 0, fail: 0 });
  const [importErrors, setImportErrors] = useState([]);
  const [compact, setCompact] = useState(false);

  function pushToast(t){
    setToasts(ts => [...ts, { id: Date.now()+Math.random(), duration: 3000, ...t }]);
  }

  function sortToggle(key){
    setSort(prev => prev === key ? `-${key}` : (prev === `-${key}` ? key : key));
    setPage(1);
  }

  const unassignedVehicles = useMemo(() => (vehicles||[]).filter(v => !v.assignedTo), [vehicles]);

  async function assignVehicleToUser(userId, vehicleId){
    if (!userId || !vehicleId) return;
    try {
      await api.post(`/vehicles/${vehicleId}/assign`, { userId });
      pushToast({ type:'success', title:'Vehicle assigned' });
      await load();
    } catch (e) {
      pushToast({ type:'error', title:'Assignment failed', message: e?.response?.data?.message });
    }
  }

  function randomPassword(len = 10) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let out = '';
    for (let i=0;i<len;i++) out += chars[Math.floor(Math.random()*chars.length)];
    return out;
  }

  async function onInvite() {
    if (!inviteForm.name.trim() || !/.+@.+\..+/.test(inviteForm.email)) { pushToast({ type:'error', title:'Fill name and valid email' }); return; }
    setInviting(true);
    try {
      const temp = randomPassword(10);
      await api.post('/users', { name: inviteForm.name.trim(), email: inviteForm.email.trim(), password: temp });
      const link = `${window.location.origin}/login?email=${encodeURIComponent(inviteForm.email)}&prefill=${encodeURIComponent(temp)}`;
      setInviteLink(link);
      pushToast({ type:'success', title:'Invite created', message:'Copy the link and share it securely.' });
      setInviteForm({ name: '', email: '' });
      await load({ page: 1 });
      setPage(1);
    } catch (e) {
      pushToast({ type:'error', title:'Invite failed', message: e?.response?.data?.message });
    } finally {
      setInviting(false);
    }
  }

  function parseCsv(text){
    const rows = [];
    let i=0, field='', row=[], inQuotes=false;
    function pushField(){ row.push(field); field=''; }
    function pushRow(){ if (row.length) rows.push(row); row=[]; }
    while (i < text.length) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i+1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else { field += c; }
      } else {
        if (c === '"') { inQuotes = true; }
        else if (c === ',') { pushField(); }
        else if (c === '\n' || c === '\r') { if (c==='\r' && text[i+1]==='\n') i++; pushField(); pushRow(); }
        else { field += c; }
      }
      i++;
    }
    pushField(); pushRow();
    return rows.filter(r=>r.some(x=>x && x.trim().length));
  }

  function onCsvFile(e){
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result||'');
      const rows = parseCsv(text);
      const headers = (rows[0]||[]).map(h=>h.trim().toLowerCase());
      const nameIdx = headers.indexOf('name');
      const emailIdx = headers.indexOf('email');
      const passwordIdx = headers.indexOf('password');
      const roleIdx = headers.indexOf('role');
      const data = rows.slice(1).map(r=>({
        name: r[nameIdx]||'', email: r[emailIdx]||'', password: r[passwordIdx]||randomPassword(10), role: (r[roleIdx]||'').toLowerCase()||'driver'
      })).filter(r=>r.name && /.+@.+\..+/.test(r.email));
      setImportRows(data);
      setImportStats({ ok: 0, fail: 0 });
      setImportErrors([]);
    };
    reader.readAsText(file);
  }

  async function startImport(){
    if (!importRows.length) { pushToast({ type:'error', title:'No valid rows' }); return; }
    setImporting(true);
    let ok = 0, fail = 0; const errs = [];
    for (const r of importRows) {
      try {
        await api.post('/users', r);
        ok++;
      } catch (e) {
        fail++; errs.push({ email: r.email, message: e?.response?.data?.message || 'Failed' });
      }
    }
    setImportStats({ ok, fail });
    setImportErrors(errs);
    await load();
    setImporting(false);
    pushToast({ type: fail? 'error':'success', title: 'Import finished', message: `${ok} ok, ${fail} failed` });
  }

  async function exportCsv(){
    try {
      const { data } = await api.get('/users', { params: { q, role, page: 1, limit: 10000, sort } });
      const rows = [['Name','Email','Role','Created']].concat((data.users||[]).map(u=>[
        u.name||'', u.email||'', u.role||'', u.createdAt ? new Date(u.createdAt).toISOString() : ''
      ]));
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `users_export_${Date.now()}.csv`; a.click();
      URL.revokeObjectURL(url);
      pushToast({ type:'success', title:'CSV exported' });
    } catch (e) {
      pushToast({ type:'error', title:'Export failed', message: e.response?.data?.message });
    }
  }

  async function load(params = {}) {
    setLoading(true);
    try {
      const [u, v] = await Promise.all([
        api.get('/users', { params: { q, role, page, limit, sort, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, ...params } }),
        api.get('/vehicles/with-last'),
      ]);
      setUsers(u.data.users || []);
      setTotal(u.data.total || 0);
      setVehicles(v.data.vehicles || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load users');
      pushToast({ type:'error', title:'Load failed', message: e.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }

  // initial load
  useEffect(() => { load(); }, []);
  // server-side query when filters/page change
  useEffect(() => { load(); }, [q, role, page, limit, sort, dateFrom, dateTo]);

  async function onCreate(e) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', password: '' });
      await load({ page: 1 });
      setPage(1);
      pushToast({ type:'success', title:'User created', message: 'User added successfully' });
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create user');
      pushToast({ type:'error', title:'Create failed', message: e.response?.data?.message });
    } finally {
      setCreating(false);
    }
  }

  async function onDelete(id) {
    setConfirmText('Delete this user?');
    setConfirmFn(()=> async ()=>{
      try {
        await api.delete(`/users/${id}`);
        setUsers((u) => u.filter((x) => x._id !== id && x.id !== id));
        pushToast({ type:'success', title:'User deleted' });
      } catch (e) {
        pushToast({ type:'error', title:'Delete failed', message: e.response?.data?.message });
      }
    });
    setConfirmOpen(true);
  }

  const valid = form.name.trim() && form.email.trim() && form.password.trim();

  // selection helpers
  const allIds = useMemo(() => users.map(u => u._id || u.id), [users]);
  const allSelected = allIds.length > 0 && allIds.every(id => selected.has(id));
  function toggleAll() {
    setSelected(s => {
      const next = new Set(s);
      if (allSelected) { allIds.forEach(id => next.delete(id)); } else { allIds.forEach(id => next.add(id)); }
      return next;
    });
  }
  function toggleOne(id) { setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }

  async function bulkDelete() {
    if (selected.size === 0) return;
    setConfirmText(`Delete ${selected.size} selected user(s)?`);
    setConfirmFn(()=> async ()=>{
      try {
        await Promise.all([...selected].map(id => api.delete(`/users/${id}`)));
        pushToast({ type:'success', title:'Deleted', message:`${selected.size} user(s) removed` });
        setSelected(new Set());
        await load();
      } catch (e) {
        pushToast({ type:'error', title:'Bulk delete failed', message: e.response?.data?.message });
      }
    });
    setConfirmOpen(true);
  }

  async function changeRole(id, newRole) {
    try {
      const { data } = await api.patch(`/users/${id}`, { role: newRole });
      setUsers(us => us.map(u => (u._id===id || u.id===id) ? { ...u, role: data.user.role } : u));
      pushToast({ type:'success', title:'Role updated' });
    } catch (e) {
      pushToast({ type:'error', title:'Role update failed', message: e.response?.data?.message });
    }
  }

  async function resetPassword(id) {
    const pwd = prompt('Enter new password (min 6 chars):');
    if (!pwd) return;
    if (pwd.length < 6) { pushToast({ type:'error', title:'Too short', message:'Minimum 6 characters' }); return; }
    try {
      await api.patch(`/users/${id}`, { password: pwd });
      pushToast({ type:'success', title:'Password reset' });
    } catch (e) {
      pushToast({ type:'error', title:'Reset failed', message: e.response?.data?.message });
    }
  }

  return (
    <>
      <SectionHeader title="Users" subtitle="Manage dispatchers and drivers" />
      <div className="grid lg:grid-cols-[22rem_1fr] gap-6 mt-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Create User</h2>
          <p className="muted mb-4">Add a dispatcher/driver account</p>
          <form onSubmit={onCreate} className="space-y-3">
            <TextField label="Name" value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} required placeholder="Jane Doe" />
            <TextField label="Email" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} required placeholder="user@company.com" />
            <TextField label="Password" type="password" showToggle value={form.password} onChange={(e)=>setForm({...form, password:e.target.value})} required placeholder="••••••••" />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={!valid || creating} className="w-full">{creating ? 'Creating...' : 'Create user'}</Button>
          </form>
        </div>
        <div className="card p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 rounded-full px-3 py-1.5 bg-white/70 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
                <input value={q} onChange={e=>{ setQ(e.target.value); setPage(1); }} placeholder="Search users" className="bg-transparent outline-none text-sm placeholder:text-gray-400" />
              </div>
              <select value={role} onChange={e=>{ setRole(e.target.value); setPage(1); }} className="input text-sm w-36">
                <option value="all">All roles</option>
                <option value="admin">Admin</option>
                <option value="dispatcher">Dispatcher</option>
                <option value="driver">Driver</option>
              </select>
              <select value={limit} onChange={e=>{ setLimit(parseInt(e.target.value)); setPage(1); }} className="input text-sm w-28">
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>
              <Button className="h-9 rounded-full px-4" variant="ghost" onClick={()=>setCompact(c=>!c)}>{compact? 'Comfortable' : 'Compact'}</Button>
            </div>
            <div className="flex items-center gap-3 mt-5 md:mt-0 flex-wrap">
              <Button className="h-9 rounded-full px-4" onClick={()=>setInviteOpen(true)}>Invite user</Button>
              <Button className="h-9 rounded-full px-4" variant="yellow" onClick={()=>setImportOpen(true)}>Import CSV</Button>
              <Button className="h-9 rounded-full px-4" variant="yellow" onClick={exportCsv}>Export CSV</Button>
              <Button className="h-9 rounded-full px-4" variant="outline" onClick={()=>load()} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</Button>
            </div>
          </div>
          <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500">Created from</label>
              <input type="date" value={dateFrom} onChange={e=>{ setDateFrom(e.target.value); setPage(1); }} className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Created to</label>
              <input type="date" value={dateTo} onChange={e=>{ setDateTo(e.target.value); setPage(1); }} className="input" />
            </div>
          </div>
          <div className="hidden sm:block max-h-[60vh] overflow-auto">
            <table className={`w-full ${compact? 'text-xs' : 'text-sm'} table-auto`}>
              <thead className="sticky top-0 bg-white/70 backdrop-blur">
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                  </th>
                  <th className="py-2 pr-4 cursor-pointer select-none" onClick={()=>sortToggle('name')}>Name {sort.includes('name') && (sort==='name' ? '↑' : '↓')}</th>
                  <th className="py-2 pr-4 cursor-pointer select-none" onClick={()=>sortToggle('email')}>Email {sort.includes('email') && (sort==='email' ? '↑' : '↓')}</th>
                  <th className="py-2 pr-4 cursor-pointer select-none" onClick={()=>sortToggle('createdAt')}>Created {sort.includes('createdAt') && (sort==='createdAt' ? '↑' : '↓')}</th>
                  <th className="py-2 pr-4">Actions</th>
                  <th className="py-2 pr-4">Assign vehicle</th>
                </tr>
              </thead>
              <tbody className="align-middle">
                {loading && (
                  [...Array(5)].map((_,i)=> (
                    <tr key={`sk-${i}`} className="border-t">
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-4 w-4 bg-gray-200 rounded" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-32" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-40" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-8 bg-gray-200 rounded w-28" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-24" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-8 bg-gray-200 rounded w-40" /></td>
                    </tr>
                  ))
                )}
                {!loading && users.map((u) => (
                  <tr key={u._id || u.id} className={`border-t hover:bg-black/5 odd:bg-black/[0.03] ${compact? '': ''}`}>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>
                      <input type="checkbox" checked={selected.has(u._id || u.id)} onChange={()=>toggleOne(u._id || u.id)} />
                    </td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>{u.name}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4 break-words`}>{u.email}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4 whitespace-nowrap`}>
                      <select value={(u.role||'').toLowerCase()} onChange={(e)=>changeRole(u._id || u.id, e.target.value)} className={`input ${compact? 'text-[11px] w-28' : 'text-xs w-36'}`}>
                        <option value="admin">Admin</option>
                        <option value="dispatcher">Dispatcher</option>
                        <option value="driver">Driver</option>
                      </select>
                    </td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4 space-x-3 whitespace-nowrap`}>
                      <button onClick={()=>resetPassword(u._id || u.id)} className="text-[color:var(--color-success-700)] hover:underline">Reset password</button>
                      <button onClick={()=>onDelete(u._id || u.id)} className="text-red-600 hover:underline">Delete</button>
                    </td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>
                      <div className="flex items-center gap-2 flex-wrap max-w-[14rem]">
                        <select className={`input ${compact? 'text-[11px]' : 'text-xs'} w-full`} defaultValue="" id={`assign-${u._id || u.id}`}>
                          <option value="">Select vehicle</option>
                          {unassignedVehicles.slice(0,50).map(v => (
                            <option key={v._id || v.id} value={v._id || v.id}>{v.name} · {v.plate}</option>
                          ))}
                        </select>
                        <Button className={`${compact? 'h-8' : 'h-8'} rounded-full px-3`} onClick={()=>{
                          const el = document.getElementById(`assign-${u._id || u.id}`);
                          const vid = el?.value; if (vid) assignVehicleToUser(u._id || u.id, vid);
                        }}>Assign</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && !users.length && (
                  <tr>
                    <td className="py-6 text-gray-500" colSpan={6}>No users match your filters</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="sm:hidden space-y-3">
            {loading && [...Array(4)].map((_,i)=> (
              <div key={`skm-${i}`} className="rounded-xl border p-3 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-40" />
                <div className="h-3 bg-gray-200 rounded w-56" />
                <div className="h-3 bg-gray-200 rounded w-24" />
              </div>
            ))}
            {!loading && users.map(u => (
              <div key={u._id || u.id} className="rounded-xl border p-3">
                <div className="font-medium" style={{color:'var(--color-warm-700)'}}>{u.name}</div>
                <div className="text-sm text-gray-600 break-words">{u.email}</div>
                <div className="text-xs text-gray-500 mt-1">Created {new Date(u.createdAt).toLocaleDateString()}</div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select value={(u.role||'').toLowerCase()} onChange={(e)=>changeRole(u._id || u.id, e.target.value)} className="input text-xs w-36">
                    <option value="admin">Admin</option>
                    <option value="dispatcher">Dispatcher</option>
                    <option value="driver">Driver</option>
                  </select>
                  <button onClick={()=>resetPassword(u._id || u.id)} className="text-[color:var(--color-success-700)] text-sm">Reset password</button>
                  <button onClick={()=>onDelete(u._id || u.id)} className="text-red-600 text-sm">Delete</button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <select className="input text-xs flex-1" defaultValue="" id={`assign-m-${u._id || u.id}`}>
                    <option value="">Select vehicle</option>
                    {unassignedVehicles.slice(0,50).map(v => (
                      <option key={v._id || v.id} value={v._id || v.id}>{v.name} · {v.plate}</option>
                    ))}
                  </select>
                  <Button className="h-8 rounded-full px-3" onClick={()=>{ const el=document.getElementById(`assign-m-${u._id || u.id}`); const vid=el?.value; if(vid) assignVehicleToUser(u._id||u.id, vid); }}>Assign</Button>
                </div>
              </div>
            ))}
            {!loading && !users.length && (
              <div className="text-gray-500 text-sm">No users match your filters</div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="yellow" onClick={bulkDelete} disabled={selected.size===0}>Delete selected</Button>
              <span className="text-sm text-gray-500">{selected.size} selected</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Button onClick={()=> setPage(p => Math.max(1, p-1))} disabled={page<=1}>Prev</Button>
              <span className="px-2">Page {page} of {pages}</span>
              <Button onClick={()=> setPage(p => Math.min(pages, p+1))} disabled={page>=pages}>Next</Button>
            </div>
          </div>
        </div>
      </div>
      <Toast toasts={toasts} onDismiss={(id)=>setToasts(ts=>ts.filter(t=>t.id!==id))} />
      {/* Invite user modal */}
      <Modal open={inviteOpen} onClose={()=>{ setInviteOpen(false); setInviteLink(''); }} title="Invite user">
        <div className="grid gap-3">
          <TextField label="Name" value={inviteForm.name} onChange={e=>setInviteForm(f=>({...f, name: e.target.value}))} placeholder="Jane Doe" />
          <TextField label="Email" value={inviteForm.email} onChange={e=>setInviteForm(f=>({...f, email: e.target.value}))} placeholder="user@company.com" />
          <div className="flex items-center gap-2 justify-end">
            <Button variant="yellow" onClick={()=>{ setInviteOpen(false); setInviteLink(''); }}>Close</Button>
            <Button onClick={onInvite} disabled={inviting}>{inviting? 'Sending...' : 'Create invite'}</Button>
          </div>
          {inviteLink && (
            <div className="mt-2">
              <label className="block text-sm mb-1">Invite link</label>
              <div className="flex items-center gap-2">
                <input className="input" readOnly value={inviteLink} />
                <Button onClick={()=>{ navigator.clipboard.writeText(inviteLink); pushToast({ type:'success', title:'Copied link' }); }}>Copy</Button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Share this link securely with the user. It pre-fills login with a temp password.</p>
            </div>
          )}
        </div>
      </Modal>

      {/* CSV Import modal */}
      <Modal open={importOpen} onClose={()=>setImportOpen(false)} title="Import users from CSV">
        <div className="space-y-3">
          <p className="text-sm text-gray-600">CSV headers: name, email, password (optional), role (admin/dispatcher/driver). Invalid rows are skipped.</p>
          <input type="file" accept=".csv,text/csv" onChange={onCsvFile} />
          {importRows.length>0 && (
            <div className="text-sm">
              <p className="mb-2">Ready to import: {importRows.length} rows</p>
              <div className="max-h-40 overflow-auto rounded border">
                <table className="min-w-full text-xs">
                  <thead><tr className="text-gray-500"><th className="p-2 text-left">Name</th><th className="p-2 text-left">Email</th><th className="p-2 text-left">Role</th></tr></thead>
                  <tbody>
                    {importRows.slice(0,10).map((r,i)=>(
                      <tr key={i} className="border-t"><td className="p-2">{r.name}</td><td className="p-2">{r.email}</td><td className="p-2">{r.role}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button variant="yellow" onClick={()=>{ setImportRows([]); setImportErrors([]); }}>Clear</Button>
                <Button onClick={startImport} disabled={importing}>{importing? 'Importing...' : 'Start import'}</Button>
              </div>
              {(importStats.ok>0 || importStats.fail>0) && (
                <p className="mt-2">Imported: {importStats.ok}, Failed: {importStats.fail}</p>
              )}
              {importErrors.length>0 && (
                <div className="mt-2">
                  <p className="text-sm text-red-600">Errors:</p>
                  <ul className="list-disc pl-5 text-sm">
                    {importErrors.slice(0,10).map((e,i)=>(<li key={i}>{e.email}: {e.message}</li>))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
      <Modal open={confirmOpen} onClose={()=>setConfirmOpen(false)} title="Confirm">
        <p className="text-gray-700">{confirmText}</p>
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="yellow" onClick={()=>setConfirmOpen(false)}>Cancel</Button>
          <Button onClick={async()=>{ const fn = confirmFn; setConfirmOpen(false); await fn(); }}>{'Confirm'}</Button>
        </div>
      </Modal>
    </>
  );
}
