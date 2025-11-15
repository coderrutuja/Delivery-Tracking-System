const { Server } = require('socket.io');

let io;

function attachSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET','POST'] },
  });

  const nsp = io.of('/tracking');

  nsp.on('connection', (socket) => {
    socket.on('join', ({ vehicleId }) => {
      if (vehicleId) socket.join(String(vehicleId));
    });
    socket.on('leave', ({ vehicleId }) => {
      if (vehicleId) socket.leave(String(vehicleId));
    });
  });
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

module.exports = { attachSocket, getIO };
