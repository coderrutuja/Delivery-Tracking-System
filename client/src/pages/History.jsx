import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../lib/api';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import Button from '../components/Button.jsx';
import SectionHeader from '../components/SectionHeader.jsx';

const dot = (color = '#624828') => L.divIcon({
  className: 'hist-marker',
  html: `<div style="width:10px;height:10px;border-radius:9999px;background:${color};box-shadow:0 0 0 2px white"></div>`,
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});

function iso(date) { return new Date(date).toISOString(); }
function startOfDay(d){ const x=new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d){ const x=new Date(d); x.setHours(23,59,59,999); return x; }

// simple grid clustering in lat/lng degrees based on zoom
function cellSizeForZoom(zoom){
  if (zoom >= 15) return 0.01;
  if (zoom >= 13) return 0.02;
  if (zoom >= 11) return 0.05;
  if (zoom >= 9) return 0.1;
  if (zoom >= 7) return 0.25;
  return 0.5;
}

function ClusterLayer({ points }){
  const [zoom, setZoom] = useState(12);
  useMapEvents({ zoomend: (e) => setZoom(e.target.getZoom()) });
  const cell = cellSizeForZoom(zoom);
  const clusters = {};
  for (const p of points) {
    const lat = p.coords.lat; const lng = p.coords.lng;
    const ky = `${Math.floor(lat/cell)}_${Math.floor(lng/cell)}`;
    if (!clusters[ky]) clusters[ky] = { lat:0, lng:0, n:0 };
    clusters[ky].lat += lat; clusters[ky].lng += lng; clusters[ky].n += 1;
  }
  const entries = Object.values(clusters).map(c => ({ lat: c.lat/c.n, lng: c.lng/c.n, n: c.n }));
  return (
    <>
      {entries.map((c, i) => (
        <Marker key={`c-${i}`} position={[c.lat, c.lng]} icon={L.divIcon({
          className:'cluster',
          html:`<div style="transform:translate(-50%,-50%);background:#f7de4f; color:#624828; border-radius:9999px; width:${Math.min(44, 18+Math.log2(c.n+1)*10)}px; height:${Math.min(44, 18+Math.log2(c.n+1)*10)}px; display:flex; align-items:center; justify-content:center; box-shadow:0 0 0 3px #fff; font-weight:600; font-size:12px;">${c.n}</div>`
        })} />
      ))}
    </>
  );
}

export default function History() {
  const [vehicles, setVehicles] = useState([]);
  const [selected, setSelected] = useState('');
  const [from, setFrom] = useState(() => startOfDay(new Date()));
  const [to, setTo] = useState(() => endOfDay(new Date()));
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);

  // playback state
  const [playing, setPlaying] = useState(false);
  const [idx, setIdx] = useState(0);
  const [speed, setSpeed] = useState(1); // steps per tick
  const timer = useRef(null);

  async function loadVehicles() {
    const { data } = await api.get('/vehicles');
    setVehicles(data.vehicles || []);
    if (!selected && data.vehicles?.length) setSelected(data.vehicles[0]._id || data.vehicles[0].id);
  }

  useEffect(() => { loadVehicles(); }, []);

  async function fetchHistory() {
    if (!selected) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/locations/${selected}`, {
        params: { from: iso(from), to: iso(to), limit: 5000 }
      });
      setPoints(data.points || []);
      setIdx(0); setPlaying(false);
    } finally { setLoading(false); }
  }

  const path = useMemo(() => points.map(p => [p.coords.lat, p.coords.lng]), [points]);
  const current = path[idx] || null;
  const center = useMemo(() => current || path[0] || [28.6139, 77.2090], [current, path]);
  const progressed = useMemo(() => path.slice(0, Math.max(1, idx+1)), [path, idx]);

  // compute summary stats
  function haversine(a, b){
    const R=6371; // km
    const toRad = (x)=>x*Math.PI/180;
    const dLat=toRad(b[0]-a[0]); const dLng=toRad(b[1]-a[1]);
    const s1=Math.sin(dLat/2), s2=Math.sin(dLng/2);
    const aa = s1*s1 + Math.cos(toRad(a[0]))*Math.cos(toRad(b[0]))*s2*s2;
    const c = 2*Math.atan2(Math.sqrt(aa), Math.sqrt(1-aa));
    return R*c;
  }
  const totalKm = useMemo(() => {
    if (path.length < 2) return 0;
    let d=0; for(let i=1;i<path.length;i++) d += haversine(path[i-1], path[i]);
    return d;
  }, [path]);
  const durationSec = useMemo(() => {
    if (points.length < 2) return 0;
    const start = new Date(points[0].at).getTime();
    const end = new Date(points[points.length-1].at).getTime();
    return Math.max(0, Math.round((end-start)/1000));
  }, [points]);
  const hhmm = (s)=>{
    const h=Math.floor(s/3600), m=Math.floor((s%3600)/60);
    return `${h}h ${m}m`;
  };

  useEffect(() => {
    if (!playing) { if (timer.current) clearInterval(timer.current); return; }
    timer.current = setInterval(() => {
      setIdx((i) => {
        const nxt = i + speed;
        if (nxt >= path.length) { setPlaying(false); return i; }
        return nxt;
      });
    }, 300);
    return () => clearInterval(timer.current);
  }, [playing, speed, path.length]);

  function exportCsv(){
    const rows = [['lat','lng','at']].concat(points.map(p => [p.coords.lat, p.coords.lng, new Date(p.at).toISOString()]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`history_${selected}_${+from}_${+to}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <>
      <SectionHeader title="History" subtitle="Playback and analyze past routes" />
      <div className="grid lg:grid-cols-[24rem_1fr] gap-6 mt-6">
        <div className="card p-6 space-y-3">
          <h2 className="text-lg font-semibold" style={{color:'var(--color-warm-600)'}}>Filters</h2>
          <label className="block text-sm">Vehicle</label>
          <select value={selected || ''} onChange={(e)=>setSelected(e.target.value)} className="input">
            {vehicles.map(v => (
              <option key={v._id || v.id} value={v._id || v.id}>{v.name} · {v.plate}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm">From</label>
              <input type="datetime-local" value={new Date(from).toISOString().slice(0,16)} onChange={(e)=>setFrom(new Date(e.target.value))} className="input" />
            </div>
            <div>
              <label className="block text-sm">To</label>
              <input type="datetime-local" value={new Date(to).toISOString().slice(0,16)} onChange={(e)=>setTo(new Date(e.target.value))} className="input" />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <Button className="h-9 rounded-full px-4" onClick={fetchHistory} disabled={!selected || loading}>{loading ? 'Loading...' : 'Load'}</Button>
            <Button className="h-9 rounded-full px-4" onClick={()=>setPlaying(p=>!p)} disabled={!path.length}>{playing ? 'Pause' : 'Play'}</Button>
            <Button className="h-9 rounded-full px-4" variant="outline" onClick={()=>{ if(path.length){ setIdx(0); } }} disabled={!path.length}>Jump to start</Button>
            <Button className="h-9 rounded-full px-4" variant="outline" onClick={()=>{ if(path.length){ setIdx(path.length-1); } }} disabled={!path.length}>Jump to end</Button>
            <Button className="h-9 rounded-full px-4" variant="yellow" onClick={exportCsv} disabled={!points.length}>Export CSV</Button>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-white/70 ring-1 ring-black/5 p-3">
              <div className="text-xs text-gray-500">Distance</div>
              <div className="text-lg font-semibold" style={{color:'var(--color-warm-700)'}}>{totalKm.toFixed(2)} km</div>
            </div>
            <div className="rounded-xl bg-white/70 ring-1 ring-black/5 p-3">
              <div className="text-xs text-gray-500">Duration</div>
              <div className="text-lg font-semibold" style={{color:'var(--color-warm-700)'}}>{hhmm(durationSec)}</div>
            </div>
          </div>
          <div>
            <label className="block text-sm">Playback speed</label>
            <select value={speed} onChange={(e)=>setSpeed(Number(e.target.value))} className="input">
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
              <option value={8}>8x</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Seek</label>
            <input type="range" min={0} max={Math.max(0, path.length-1)} value={idx} onChange={(e)=>setIdx(Number(e.target.value))} className="w-full" />
            <div className="text-xs text-right">{idx+1} / {path.length}</div>
          </div>
          <p className="muted">Large datasets are clustered automatically; zoom in to expand clusters.</p>
        </div>
        <div className="card p-0 overflow-hidden">
          <MapContainer center={center} zoom={12} style={{height:'70vh', width:'100%'}}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
            {!!path.length && <Polyline positions={progressed} pathOptions={{ color: '#4bfa6e', weight: 4, opacity: 0.8 }} />}
            {points.length > 700 ? (
              <ClusterLayer points={points} />
            ) : (
              <>
                {points.slice(0,1).map((p, i) => (
                  <Marker key={`start-${i}`} position={[p.coords.lat, p.coords.lng]} icon={dot('#4bfa6e')}>
                    <Popup>Start: {new Date(p.at).toLocaleString()}</Popup>
                  </Marker>
                ))}
                {points.slice(-1).map((p, i) => (
                  <Marker key={`end-${i}`} position={[p.coords.lat, p.coords.lng]} icon={dot('#f7de4f')}>
                    <Popup>End: {new Date(p.at).toLocaleString()}</Popup>
                  </Marker>
                ))}
              </>
            )}
            {current && (
              <Marker position={current} icon={dot('#4bfa6e')}>
                <Popup>
                  Point {idx+1} of {path.length}
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      </div>
    </>
  );
}
