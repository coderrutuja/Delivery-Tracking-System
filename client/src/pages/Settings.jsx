import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import TextField from '../components/TextField.jsx';
import Button from '../components/Button.jsx';
import Toast from '../components/Toast.jsx';
import api from '../lib/api';
import { useAuth } from '../context/authStore';

export default function Settings(){
  const { admin, fetchMe } = useAuth();
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [pwd, setPwd] = useState({ current:'', next:'' });
  const [prefs, setPrefs] = useState({ theme: localStorage.getItem('theme') || 'light', notifyEmail: true });
  const [org, setOrg] = useState({ primary:'#18b842', accent:'#f7de4f', dark:'#624828' });
  const [channels, setChannels] = useState({ email:true, sms:false, inapp:true });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [toasts, setToasts] = useState([]);
  function pushToast(t){ setToasts(ts=>[...ts,{ id:Date.now()+Math.random(), duration:3000, ...t }]); }

  useEffect(()=>{ if (admin) setProfile({ name: admin.name||'', email: admin.email||'' }); }, [admin]);

  async function saveProfile(e){
    e.preventDefault(); setSavingProfile(true);
    try {
      await api.patch('/auth/me', { name: profile.name, email: profile.email });
      await fetchMe();
      pushToast({ type:'success', title:'Profile saved' });
    } catch (e) {
      pushToast({ type:'error', title:'Save failed', message: e?.response?.data?.message });
    } finally { setSavingProfile(false); }
  }

  async function changePassword(e){
    e.preventDefault(); if (!pwd.next || pwd.next.length < 6) { pushToast({ type:'error', title:'Minimum 6 chars' }); return; }
    setSavingPwd(true);
    try {
      await api.post('/auth/change-password', { current: pwd.current, next: pwd.next });
      setPwd({ current:'', next:'' });
      pushToast({ type:'success', title:'Password updated' });
    } catch (e) {
      pushToast({ type:'error', title:'Update failed', message: e?.response?.data?.message });
    } finally { setSavingPwd(false); }
  }

  function savePrefs(){
    localStorage.setItem('theme', prefs.theme);
    document.documentElement.dataset.theme = prefs.theme;
    pushToast({ type:'success', title:'Preferences saved' });
  }

  function saveOrg(){
    // Persist locally for now; could POST to backend if desired
    localStorage.setItem('org_colors', JSON.stringify(org));
    document.documentElement.style.setProperty('--color-success-600', org.primary);
    document.documentElement.style.setProperty('--color-sun-500', org.accent);
    document.documentElement.style.setProperty('--color-warm-700', org.dark);
    pushToast({ type:'success', title:'Brand colors saved' });
  }

  function saveChannels(){
    localStorage.setItem('notify_channels', JSON.stringify(channels));
    pushToast({ type:'success', title:'Notification channels saved' });
  }

  return (
    <>
      <SectionHeader title="Settings" subtitle="Manage your profile and preferences" />
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Profile</h2>
          <p className="muted mb-4">Update your name and email</p>
          <form onSubmit={saveProfile} className="space-y-3">
            <TextField label="Name" value={profile.name} onChange={(e)=>setProfile({...profile, name:e.target.value})} />
            <TextField label="Email" value={profile.email} onChange={(e)=>setProfile({...profile, email:e.target.value})} />
            <Button type="submit" disabled={savingProfile}>{savingProfile? 'Saving...' : 'Save profile'}</Button>
          </form>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Password</h2>
          <p className="muted mb-4">Change your password</p>
          <form onSubmit={changePassword} className="space-y-3">
            <TextField label="Current password" type="password" value={pwd.current} onChange={(e)=>setPwd({...pwd, current:e.target.value})} />
            <TextField label="New password" type="password" value={pwd.next} onChange={(e)=>setPwd({...pwd, next:e.target.value})} />
            <Button type="submit" disabled={savingPwd}>{savingPwd? 'Updating...' : 'Update password'}</Button>
          </form>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Preferences</h2>
          <p className="muted mb-4">Personalize your experience</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm">Theme</label>
              <select className="input" value={prefs.theme} onChange={(e)=>setPrefs({...prefs, theme:e.target.value})}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div className="flex items-center gap-2 mt-6">
              <input id="notify-email" type="checkbox" checked={prefs.notifyEmail} onChange={(e)=>setPrefs({...prefs, notifyEmail:e.target.checked})} />
              <label htmlFor="notify-email" className="text-sm">Email notifications</label>
            </div>
          </div>
          <div className="mt-3">
            <Button onClick={savePrefs}>Save preferences</Button>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Organization</h2>
          <p className="muted mb-4">Brand colors</p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm">Primary</label>
              <input type="color" className="input p-1 h-10" value={org.primary} onChange={(e)=>setOrg({...org, primary:e.target.value})} />
            </div>
            <div>
              <label className="block text-sm">Accent</label>
              <input type="color" className="input p-1 h-10" value={org.accent} onChange={(e)=>setOrg({...org, accent:e.target.value})} />
            </div>
            <div>
              <label className="block text-sm">Dark</label>
              <input type="color" className="input p-1 h-10" value={org.dark} onChange={(e)=>setOrg({...org, dark:e.target.value})} />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button onClick={saveOrg}>Save brand</Button>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="inline-block w-5 h-5 rounded" style={{background:org.primary}} />
              <span className="inline-block w-5 h-5 rounded" style={{background:org.accent}} />
              <span className="inline-block w-5 h-5 rounded" style={{background:org.dark}} />
            </div>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1" style={{color:'var(--color-warm-600)'}}>Notification channels</h2>
          <p className="muted mb-4">Choose how you receive alerts</p>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={channels.email} onChange={(e)=>setChannels({...channels, email:e.target.checked})} /> Email</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={channels.sms} onChange={(e)=>setChannels({...channels, sms:e.target.checked})} /> SMS (placeholder)</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={channels.inapp} onChange={(e)=>setChannels({...channels, inapp:e.target.checked})} /> In-app</label>
          </div>
          <div className="mt-3">
            <Button onClick={saveChannels}>Save channels</Button>
          </div>
        </div>
      </div>
      <Toast toasts={toasts} onDismiss={(id)=>setToasts(ts=>ts.filter(t=>t.id!==id))} />
    </>
  );
}
