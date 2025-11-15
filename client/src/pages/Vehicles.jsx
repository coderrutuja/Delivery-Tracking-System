import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import Button from '../components/Button.jsx';
import TextField from '../components/TextField.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import Toast from '../components/Toast.jsx';
import Modal from '../components/Modal.jsx';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', plate: '', type: 'van', assignee: '' });
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [vtype, setVtype] = useState('all');
  const [vstatus, setVstatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [toasts, setToasts] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [confirmFn, setConfirmFn] = useState(()=>()=>{});
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importStats, setImportStats] = useState({ ok: 0, fail: 0 });
  const [importErrors, setImportErrors] = useState([]);
  const [compact, setCompact] = useState(false);

  function pushToast(t){ setToasts(ts=>[...ts,{ id: Date.now()+Math.random(), duration:3000, ...t }]); }

  async function load() {
    setLoading(true);
    try {
      const [vRes, uRes] = await Promise.all([
        api.get('/vehicles/with-last'),
        api.get('/users'),
      ]);
      setVehicles(vRes.data.vehicles || []);
      setUsers(uRes.data.users || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load vehicles/users');
      pushToast({ type:'error', title:'Load failed', message:e.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function isValidPlateFormat(p){
    const raw = (p||'').toUpperCase().replace(/\s|-/g,'');
    return /^[A-Z]{2}\d{1,2}[A-Z]{0,2}\d{4}$/.test(raw);
  }

  async function onCreate(e) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const { data } = await api.post('/vehicles', { name: form.name, plate: form.plate, type: form.type });
      if (form.assignee) {
        try { await api.post(`/vehicles/${data.vehicle._id || data.vehicle.id}/assign`, { userId: form.assignee }); } catch {}
      }
      setForm({ name: '', plate: '', type: 'van', assignee: '' });
      await load();
      pushToast({ type:'success', title:'Vehicle created' });
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create vehicle');
      pushToast({ type:'error', title:'Create failed', message:e.response?.data?.message });
    } finally {
      setCreating(false);
    }
  }

  async function onAssign(vehicleId, userId) {
    try {
      await api.post(`/vehicles/${vehicleId}/assign`, { userId });
      await load();
      pushToast({ type:'success', title:'Assigned' });
    } catch (e) {
      pushToast({ type:'error', title:'Assign failed', message:e.response?.data?.message });
    }
  }

  async function onDelete(id) {
    setConfirmText('Delete this vehicle?');
    setConfirmFn(()=> async ()=>{
      try {
        await api.delete(`/vehicles/${id}`);
        setVehicles((vs)=>vs.filter((x)=> (x._id||x.id) !== id));
        pushToast({ type:'success', title:'Vehicle deleted' });
      } catch (e) {
        pushToast({ type:'error', title:'Delete failed', message:e.response?.data?.message });
      }
    });
    setConfirmOpen(true);
  }

  const valid = form.name.trim() && form.plate.trim() && isValidPlateFormat(form.plate);

  const filtered = useMemo(() => {
    const query = q.toLowerCase().trim();
    return vehicles.filter(v => {
      const qOk = !query || (v.name||'').toLowerCase().includes(query) || (v.plate||'').toLowerCase().includes(query);
      const typeOk = vtype==='all' || (v.type||'')===vtype;
      const status = v.derivedStatus || v.status || 'idle';
      const statusOk = vstatus==='all' || status===vstatus;
      const created = v.createdAt ? new Date(v.createdAt) : null;
      const df = dateFrom ? new Date(dateFrom) : null;
      const dt = dateTo ? new Date(dateTo+'T23:59:59.999') : null;
      const dateOk = !created || (!df || created>=df) && (!dt || created<=dt);
      return qOk && typeOk && statusOk && dateOk;
    });
  }, [vehicles, q, vtype, vstatus, dateFrom, dateTo]);

  function exportCsv(){
    const rows = [['Name','Plate','Type','Status','Assigned','Created']].concat(filtered.map(v=>[
      v.name||'', v.plate||'', v.type||'', v.derivedStatus||v.status||'', v.assignedTo?.name||'', v.createdAt? new Date(v.createdAt).toISOString():''
    ]));
    const csv = rows.map(r => r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=`vehicles_export_${Date.now()}.csv`; a.click(); URL.revokeObjectURL(url);
    pushToast({ type:'success', title:'CSV exported' });
  }

  function parseCsv(text){
    const rows=[]; let i=0, field='', row=[], inQ=false; const pushF=()=>{row.push(field); field='';}; const pushR=()=>{ if(row.length) rows.push(row); row=[]; };
    while(i<text.length){ const c=text[i]; if(inQ){ if(c==='"'){ if(text[i+1]==='"'){ field+='"'; i++; } else inQ=false; } else field+=c; } else { if(c==='"') inQ=true; else if(c===',') pushF(); else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; pushF(); pushR(); } else field+=c; } i++; }
    pushF(); pushR(); return rows.filter(r=>r.some(x=>x&&x.trim().length));
  }

  function onCsvFile(e){
    const file=e.target.files?.[0]; if(!file) return; const reader=new FileReader(); reader.onload=()=>{
      const rows=parseCsv(String(reader.result||'')); const headers=(rows[0]||[]).map(h=>h.trim().toLowerCase());
      const idxName=headers.indexOf('name'); const idxPlate=headers.indexOf('plate'); const idxType=headers.indexOf('type'); const idxAssignee=headers.indexOf('assigneeemail');
      const data=rows.slice(1).map(r=>({ name:r[idxName]||'', plate:r[idxPlate]||'', type:(r[idxType]||'van').toLowerCase(), assigneeEmail:r[idxAssignee]||'' }))
        .filter(r=>r.name && isValidPlateFormat(r.plate));
      setImportRows(data); setImportStats({ok:0,fail:0}); setImportErrors([]);
    }; reader.readAsText(file);
  }

  async function startImport(){
    if(!importRows.length){ pushToast({type:'error', title:'No valid rows'}); return; }
    setImporting(true); let ok=0, fail=0; const errs=[]; const emailToId=new Map(users.map(u=>[u.email, u._id||u.id]));
    for(const r of importRows){
      try{
        const { data } = await api.post('/vehicles', { name:r.name, plate:r.plate, type:r.type });
        if(r.assigneeEmail && emailToId.get(r.assigneeEmail)){
          try { await api.post(`/vehicles/${data.vehicle._id || data.vehicle.id}/assign`, { userId: emailToId.get(r.assigneeEmail) }); } catch {}
        }
        ok++;
      }catch(e){ fail++; errs.push({ plate:r.plate, message:e?.response?.data?.message||'Failed' }); }
    }
    setImportStats({ok,fail}); setImportErrors(errs); await load(); setImporting(false);
    pushToast({ type: fail? 'error':'success', title:'Import finished', message:`${ok} ok, ${fail} failed` });
  }

  return (
    <>
      <SectionHeader title="Vehicles" subtitle="Manage fleet, assignments and statuses" />
      <div className="grid lg:grid-cols-[22rem_1fr] gap-6 mt-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Create Vehicle</h2>
          <p className="muted mb-4">Add a vehicle to your fleet</p>
          <form onSubmit={onCreate} className="space-y-3">
            <TextField label="Name" value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} required placeholder="Delivery Van" />
            <div>
              <TextField label="Plate" value={form.plate} onChange={(e)=>setForm({...form, plate:e.target.value})} required placeholder="MH12AB1234" />
              {form.plate && !isValidPlateFormat(form.plate) && <p className="text-xs text-red-600 mt-1">Invalid plate format (e.g., KA01AB1234)</p>}
            </div>
            <div>
              <label className="block text-sm font-medium" style={{color:'var(--color-warm-600)'}}>Type</label>
              <select value={form.type} onChange={(e)=>setForm({...form, type:e.target.value})} className="mt-1 input">
                <option value="van">Van</option>
                <option value="truck">Truck</option>
                <option value="bike">Bike</option>
                <option value="car">Car</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium" style={{color:'var(--color-warm-600)'}}>Assign to user</label>
              <select className="input" value={form.assignee} onChange={(e)=>setForm({...form, assignee:e.target.value})}>
                <option value="">Unassigned</option>
                {users.map(u=> <option key={u._id || u.id} value={u._id || u.id}>{u.name} · {u.email}</option>)}
              </select>
              <p className="text-xs text-gray-500 mt-1">You can change this later from the table.</p>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={!valid || creating} className="w-full">{creating ? 'Creating...' : 'Create vehicle'}</Button>
          </form>
        </div>
        <div className="card p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 rounded-full px-3 py-1.5 bg-white/70 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
                <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search vehicles" className="bg-transparent outline-none text-sm placeholder:text-gray-400" />
              </div>
              <select value={vtype} onChange={e=>setVtype(e.target.value)} className="input text-sm w-36">
                <option value="all">All types</option>
                <option value="van">Van</option>
                <option value="truck">Truck</option>
                <option value="bike">Bike</option>
                <option value="car">Car</option>
              </select>
              <select value={vstatus} onChange={e=>setVstatus(e.target.value)} className="input text-sm w-36">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="idle">Idle</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <Button className="h-9 rounded-full px-4" variant="ghost" onClick={()=>setCompact(c=>!c)}>{compact? 'Comfortable' : 'Compact'}</Button>
            </div>
            <div className="flex items-center gap-3 mt-5 md:mt-0 flex-wrap">
              <Button className="h-9 rounded-full px-4" variant="yellow" onClick={()=>setImportOpen(true)}>Import CSV</Button>
              <Button className="h-9 rounded-full px-4" variant="yellow" onClick={exportCsv}>Export CSV</Button>
              <Button className="h-9 rounded-full px-4" variant="outline" onClick={load} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</Button>
            </div>
          </div>
          <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500">Created from</label>
              <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Created to</label>
              <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="input" />
            </div>
          </div>
          <div className="hidden sm:block max-h-[60vh] overflow-auto">
            <table className={`w-full ${compact? 'text-xs' : 'text-sm'} table-auto`}>
              <thead className="sticky top-0 bg-white/70 backdrop-blur">
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Plate</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Assigned To</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Last ping</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="align-middle">
                {loading && (
                  [...Array(5)].map((_,i)=> (
                    <tr key={`sk-v-${i}`} className="border-t">
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-28" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-24" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-16" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-5 bg-gray-200 rounded w-24" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-28" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-3 bg-gray-200 rounded w-20" /></td>
                      <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}><div className="h-8 bg-gray-200 rounded w-40" /></td>
                    </tr>
                  ))
                )}
                {!loading && filtered.map((v) => (
                  <tr key={v._id || v.id} className={`border-t hover:bg-black/5 odd:bg-black/[0.03]`}>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>{v.name}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4 break-words`}>{v.plate}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>{v.type}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>
                      <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs ${v.derivedStatus==='active' ? 'bg-[color:var(--color-success-600)]/15 text-[color:var(--color-success-700)]' : v.status==='maintenance' ? 'bg-amber-100 text-amber-800' : 'bg-gray-200 text-gray-700'}`}>
                        <span className={`h-2 w-2 rounded-full ${v.derivedStatus==='active' ? 'bg-[color:var(--color-success-600)]' : v.status==='maintenance' ? 'bg-amber-600' : 'bg-gray-500'}`}></span>
                        {v.derivedStatus || v.status || 'idle'}
                      </span>
                    </td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>{v.assignedTo ? v.assignedTo.name : <span className="text-gray-400">Unassigned</span>}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4 whitespace-nowrap`}>{v.lastPing ? timeAgo(v.lastPing) : <span className="text-gray-400">—</span>}</td>
                    <td className={`${compact? 'py-1.5' : 'py-2'} pr-4`}>
                      <div className="flex items-center gap-2 flex-wrap max-w-[16rem]">
                        <select value={v.assignedTo?._id || ''} onChange={(e)=>onAssign(v._id || v.id, e.target.value || null)} className={`input ${compact? 'text-[11px]' : 'text-xs'} w-full`}>
                          <option value="">Unassigned</option>
                          {users.map((u) => (
                            <option key={u._id || u.id} value={u._id || u.id}>{u.name}</option>
                          ))}
                        </select>
                        <button onClick={()=>onDelete(v._id || v.id)} className="text-red-600 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && !filtered.length && (
                  <tr>
                    <td className="py-6 text-gray-500" colSpan={5}>No vehicles yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="sm:hidden space-y-3">
            {loading && [...Array(4)].map((_,i)=> (
              <div key={`skmv-${i}`} className="rounded-xl border p-3 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-40" />
                <div className="h-3 bg-gray-200 rounded w-56" />
                <div className="h-3 bg-gray-200 rounded w-24" />
              </div>
            ))}
            {!loading && filtered.map(v => (
              <div key={v._id || v.id} className="rounded-xl border p-3">
                <div className="font-medium" style={{color:'var(--color-warm-700)'}}>{v.name} <span className="muted">· {v.plate}</span></div>
                <div className="text-sm text-gray-600">Type: {v.type} · Status: {v.derivedStatus||v.status||'idle'}</div>
                <div className="text-xs text-gray-500 mt-1">Driver: {v.assignedTo? v.assignedTo.name : 'Unassigned'}</div>
                <div className="text-xs text-gray-500">Last ping: {v.lastPing ? timeAgo(v.lastPing) : '—'}</div>
                <div className="mt-3 flex items-center gap-2">
                  <select value={v.assignedTo?._id || ''} onChange={(e)=>onAssign(v._id || v.id, e.target.value || null)} className="input text-xs flex-1">
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id || u.id} value={u._id || u.id}>{u.name}</option>
                    ))}
                  </select>
                  <button onClick={()=>onDelete(v._id || v.id)} className="text-red-600 text-sm">Delete</button>
                </div>
              </div>
            ))}
            {!loading && !filtered.length && (
              <div className="text-gray-500 text-sm">No vehicles yet</div>
            )}
          </div>
        </div>
      </div>
      <Toast toasts={toasts} onDismiss={(id)=>setToasts(ts=>ts.filter(t=>t.id!==id))} />
      <Modal open={confirmOpen} onClose={()=>setConfirmOpen(false)} title="Confirm">
        <p className="text-gray-700">{confirmText}</p>
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="yellow" onClick={()=>setConfirmOpen(false)}>Cancel</Button>
          <Button onClick={async()=>{ const fn = confirmFn; setConfirmOpen(false); await fn(); }}>Confirm</Button>
        </div>
      </Modal>
      <Modal open={importOpen} onClose={()=>setImportOpen(false)} title="Import vehicles from CSV">
        <div className="space-y-3">
          <p className="text-sm text-gray-600">CSV headers: name, plate, type (van/truck/bike/car), assigneeEmail (optional)</p>
          <input type="file" accept=".csv,text/csv" onChange={onCsvFile} />
          {importRows.length>0 && (
            <div className="text-sm">
              <p className="mb-2">Ready to import: {importRows.length} rows</p>
              <div className="max-h-40 overflow-auto rounded border">
                <table className="min-w-full text-xs">
                  <thead><tr className="text-gray-500"><th className="p-2 text-left">Name</th><th className="p-2 text-left">Plate</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Assignee</th></tr></thead>
                  <tbody>
                    {importRows.slice(0,10).map((r,i)=>(
                      <tr key={i} className="border-t"><td className="p-2">{r.name}</td><td className="p-2">{r.plate}</td><td className="p-2">{r.type}</td><td className="p-2">{r.assigneeEmail||'—'}</td></tr>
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
                    {importErrors.slice(0,10).map((e,i)=>(<li key={i}>{e.plate}: {e.message}</li>))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
