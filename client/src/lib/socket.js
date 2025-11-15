import { io } from 'socket.io-client';

let socket;

export function getSocket() {
  if (socket) return socket;
  // derive WS base from VITE_API_URL (http://localhost:5000/api -> ws://localhost:5000)
  const api = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const url = api.replace(/\/?api\/?$/, '');
  const ws = url.replace('http://', 'ws://').replace('https://', 'wss://');
  socket = io(`${ws}/tracking`, { transports: ['websocket'] });
  return socket;
}

export function joinVehicle(vehicleId) {
  const s = getSocket();
  s.emit('join', { vehicleId });
}

export function leaveVehicle(vehicleId) {
  const s = getSocket();
  s.emit('leave', { vehicleId });
}
