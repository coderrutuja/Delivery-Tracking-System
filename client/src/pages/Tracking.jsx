import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../lib/api';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { getSocket, joinVehicle, leaveVehicle } from '../lib/socket';
import Button from '../components/Button.jsx';
import SectionHeader from '../components/SectionHeader.jsx';

const vehicleIcon = (color = '#4bfa6e') => L.divIcon({
  className: 'vehicle-marker',
  html: `<div style="width:14px;height:14px;border-radius:9999px;background:${color};box-shadow:0 0 0 2px white,0 0 0 4px ${color}33"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function FlyTo({ center }) {
  const map = useMap();
  useEffect(() => { if (center) map.flyTo(center, 13, { duration: 0.8 }); }, [center]);
  return null;
}

// Some preset routes (Delhi area) as simple polyline coordinates
const ROUTES = [
  { id: 'ring-road', name: 'Ring Road Loop', path: [
    [28.6139,77.2090],[28.628,77.22],[28.64,77.19],[28.63,77.16],[28.60,77.17],[28.59,77.20],[28.603,77.225],[28.6139,77.2090]
  ]},
  { id: 'airport', name: 'Airport Run', path: [
    [28.6139,77.2090],[28.60,77.18],[28.585,77.16],[28.555,77.09]
  ]},
  { id: 'random', name: 'Random Walk', path: [] },
];

export default function Tracking() {
  const [vehicles, setVehicles] = useState([]);
  const [focus, setFocus] = useState(null);
  const [positions, setPositions] = useState({}); // {vehicleId: {lat,lng,speed,at}}
  const [simConfig, setSimConfig] = useState({}); // {vehicleId: {active, speed: km/h, routeId, idx}}
  const timers = useRef({});
  const [status, setStatus] = useState('all');
  const [driverQ, setDriverQ] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeOnly, setActiveOnly] = useState(false);
  const [recent, setRecent] = useState({}); // {vehicleId: [{lat,lng,at,speed}]}

  async function load() {
    const { data } = await api.get('/vehicles');
    const list = data.vehicles || [];
    setVehicles(list);
    if (!focus && list.length) setFocus(list[0]._id || list[0].id);
    // init sim config for all
    const cfg = {};
    list.forEach(v => { cfg[v._id||v.id] = { active: false, speed: 30, routeId: 'random', idx: 0 }; });
    setSimConfig(cfg);
  }

  useEffect(() => { load(); }, []);

  // subscribe to all vehicles we might care about
  useEffect(() => {
    const s = getSocket();
    const handler = (msg) => {
      setPositions((prev) => ({ ...prev, [msg.vehicleId]: { lat: msg.lat, lng: msg.lng, speed: msg.speed, at: msg.at } }));
      setRecent((prev) => {
        const arr = (prev[msg.vehicleId] || []).slice(-4); // keep last 4, add new -> 5
        return { ...prev, [msg.vehicleId]: [...arr, { lat: msg.lat, lng: msg.lng, speed: msg.speed, at: msg.at }] };
      });
    };
    s.on('location', handler);
    // join all current vehicles
    vehicles.forEach(v => joinVehicle(v._id||v.id));
    return () => {
      s.off('location', handler);
      vehicles.forEach(v => leaveVehicle(v._id||v.id));
    };
  }, [vehicles]);

  function nextPointRandom(base){
    const lat = (base?.lat ?? 28.6139) + (Math.random() - 0.5) * 0.002;
    const lng = (base?.lng ?? 77.2090) + (Math.random() - 0.5) * 0.002;
    return { lat, lng };
  }

  function stepAlongRoute(routePath, idx, step=1){
    if (!routePath.length) return { idx, point: null };
    const nextIdx = (idx + step) % routePath.length;
    const [lat, lng] = routePath[nextIdx];
    return { idx: nextIdx, point: { lat, lng } };
  }

  function startSim(vehicleId) {
    stopSim(vehicleId);
    const cfg = simConfig[vehicleId] || { speed: 30, routeId: 'random', idx: 0 };
    const intervalMs = 1200; // base tick
    const tick = async () => {
      const base = positions[vehicleId];
      let target;
      if (cfg.routeId === 'random') {
        target = nextPointRandom(base);
      } else {
        const route = ROUTES.find(r => r.id === cfg.routeId);
        const step = Math.max(1, Math.round(cfg.speed / 20));
        const r = stepAlongRoute(route.path, cfg.idx, step);
        cfg.idx = r.idx;
        target = r.point || nextPointRandom(base);
      }
      try { await api.post('/locations', { vehicleId, lat: target.lat, lng: target.lng, speed: cfg.speed }); } catch {}
    };
    timers.current[vehicleId] = setInterval(tick, 1200);
  }

  function stopSim(vehicleId) {
    const t = timers.current[vehicleId];
    if (t) clearInterval(t);
    delete timers.current[vehicleId];
  }

  function toggleSim(vehicleId, active) {
    setSimConfig((prev) => ({ ...prev, [vehicleId]: { ...prev[vehicleId], active } }));
    if (active) startSim(vehicleId); else stopSim(vehicleId);
  }

  function setSpeed(vehicleId, speed) {
    setSimConfig((prev) => ({ ...prev, [vehicleId]: { ...prev[vehicleId], speed: Number(speed) } }));
  }

  function setRoute(vehicleId, routeId) {
    setSimConfig((prev) => ({ ...prev, [vehicleId]: { ...prev[vehicleId], routeId } }));
  }

  useEffect(() => () => { // cleanup on unmount
    Object.keys(timers.current).forEach(stopSim);
  }, []);

  const center = useMemo(() => {
    const p = positions[focus];
    if (p) return [p.lat, p.lng];
    return [28.6139, 77.2090];
  }, [positions, focus]);

  const filteredVehicles = useMemo(() => {
    const q = driverQ.trim().toLowerCase();
    return vehicles.filter(v => {
      const st = (v.derivedStatus || v.status || 'idle');
      const stOk = status==='all' || st===status;
      const drv = (v.assignedTo?.name || v.assignedTo?.email || '').toLowerCase();
      const drvOk = !q || drv.includes(q);
      const activeOk = !activeOnly || !!positions[v._id||v.id];
      return stOk && drvOk && activeOk;
    });
  }, [vehicles, status, driverQ, activeOnly, positions]);

  return (
    <>
      <SectionHeader title="Live Tracking" subtitle="Monitor vehicles in real time" />
      <div className="grid lg:grid-cols-[28rem_1fr] gap-6 mt-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold" style={{color:'var(--color-warm-600)'}}>Simulator</h2>
          <div className="flex items-center gap-2">
            <label className="text-sm">Map focus</label>
            <select value={focus || ''} onChange={(e)=>setFocus(e.target.value)} className="input w-full">
              {filteredVehicles.map(v => (
                <option key={v._id || v.id} value={v._id || v.id}>{v.name} · {v.plate}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-sm">Status</label>
              <select value={status} onChange={(e)=>setStatus(e.target.value)} className="input">
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="idle">Idle</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
            <div>
              <label className="text-sm">Driver</label>
              <input className="input" placeholder="Search driver" value={driverQ} onChange={(e)=>setDriverQ(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={activeOnly} onChange={(e)=>setActiveOnly(e.target.checked)} /> Active only
            </label>
          </div>
          <div className="space-y-3 max-h-[50vh] overflow-auto pr-1">
            {filteredVehicles.map(v => {
              const id = v._id||v.id; const cfg = simConfig[id] || { active:false, speed:30, routeId:'random' };
              return (
                <div key={id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium cursor-pointer" onClick={()=>{ setFocus(id); setDrawerOpen(true); }}>{v.name} <span className="muted">· {v.plate}</span></div>
                    <div className="flex items-center gap-2">
                      <Button variant={cfg.active ? 'yellow' : 'primary'} onClick={()=>toggleSim(id, !cfg.active)}>
                        {cfg.active ? 'Stop' : 'Start'}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 items-center">
                    <div>
                      <label className="text-sm">Speed (km/h)</label>
                      <input type="range" min="5" max="100" value={cfg.speed} onChange={(e)=>setSpeed(id, e.target.value)} className="w-full" />
                      <div className="text-xs text-right">{cfg.speed} km/h</div>
                    </div>
                    <div>
                      <label className="text-sm">Route</label>
                      <select value={cfg.routeId} onChange={(e)=>setRoute(id, e.target.value)} className="input">
                        {ROUTES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button className="h-9 rounded-full px-3" variant="yellow" onClick={()=>Object.keys(simConfig).forEach(id=>toggleSim(id, false))}>Stop All</Button>
            <Button className="h-9 rounded-full px-3" onClick={()=>Object.keys(simConfig).forEach(id=>toggleSim(id, true))}>Start All</Button>
            <Button className="h-9 rounded-full px-3" variant="yellow" onClick={()=>setPositions({})}>Clear Markers</Button>
          </div>
          <p className="muted">Each tick posts a point to the API, which broadcasts to Socket.io. Speed and route affect step distance.</p>
        </div>
        <div className="card p-0 overflow-hidden">
          <MapContainer center={center} zoom={12} style={{height:'70vh', width:'100%'}}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
            <FlyTo center={center} />
            {/* Show preset routes */}
            {ROUTES.filter(r=>r.path.length).map(r => (
              <Polyline key={r.id} positions={r.path} pathOptions={{ color: '#e8cf3f', weight: 3, opacity: 0.5 }} />
            ))}
            {Object.entries(positions).filter(([vid])=> filteredVehicles.some(v=> (v._id||v.id)===vid)).map(([vid, p]) => (
              <Marker key={vid} position={[p.lat, p.lng]} icon={vehicleIcon(vid===focus? '#4bfa6e' : '#e8cf3f')}>
                <Popup>
                  <div className="text-sm">
                    <div><strong>Vehicle:</strong> {vehicles.find(v => (v._id||v.id)===vid)?.name}</div>
                    <div><strong>Speed:</strong> {p.speed?.toFixed?.(0) || 0} km/h</div>
                    <div><strong>Time:</strong> {new Date(p.at || Date.now()).toLocaleTimeString()}</div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          {/* Drawer */}
          <div className={`fixed right-4 bottom-4 sm:top-24 sm:bottom-auto z-20 w-[22rem] transition-all ${drawerOpen? 'translate-x-0 opacity-100':'translate-x-4 opacity-0 pointer-events-none'}`}>
            <div className="rounded-2xl bg-white/80 backdrop-blur-xl shadow-xl ring-1 ring-black/5 p-4">
              {(() => {
                const v = vehicles.find(v => (v._id||v.id)===focus);
                const p = positions[focus];
                if (!v) return <div className="text-sm text-gray-500">Select a vehicle</div>;
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold" style={{color:'var(--color-warm-700)'}}>{v.name}</div>
                      <button className="text-sm text-gray-500 hover:underline" onClick={()=>setDrawerOpen(false)}>Close</button>
                    </div>
                    <div className="text-sm text-gray-600">Plate: {v.plate}</div>
                    <div className="text-sm text-gray-600">Driver: {v.assignedTo? (v.assignedTo.name||v.assignedTo.email): 'Unassigned'}</div>
                    <div className="text-sm text-gray-600">Status: {v.derivedStatus||v.status||'idle'}</div>
                    <div className="text-sm text-gray-600">Last ping: {p? new Date(p.at).toLocaleString() : '—'}</div>
                    {!!(recent[focus]?.length) && (
                      <div className="text-sm text-gray-600">
                        <div className="font-medium mb-1">Recent pings</div>
                        <ul className="text-xs space-y-1 max-h-28 overflow-auto pr-1">
                          {recent[focus].slice().reverse().map((r, i)=> (
                            <li key={i} className="flex items-center justify-between">
                              <span>{new Date(r.at).toLocaleTimeString()}</span>
                              <span className="text-gray-500">{Math.round(r.speed||0)} km/h</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-2">
                      <Button className="h-9 rounded-full px-3" onClick={()=>setFocus(v._id||v.id)}>Center map</Button>
                      <Button className="h-9 rounded-full px-3" variant="yellow" onClick={()=>setPositions(prev=>({ ...prev, [v._id||v.id]: undefined }))}>Clear marker</Button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
