const { Server } = require('socket.io');

let io = null;


function isValidEventId(value) {
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*' }, 
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join-event', (eventId) => {
      if (!isValidEventId(eventId)) {
        
        socket.emit('error-message', 'Invalid event id');
        return;
      }
      socket.join(eventId);
      console.log(`Socket ${socket.id} joined event room: ${eventId}`);
      
      socket.emit('joined-event', eventId);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}


function getIO() {
  if (!io) {
    throw new Error('Socket.io is not initialized yet');
  }
  return io;
}

module.exports = { initSocket, getIO };
