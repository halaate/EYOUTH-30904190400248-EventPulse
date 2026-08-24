/**
 * Socket.io setup.
 *
 * Each event gets its own room named after the event id.
 * Clients join a room by emitting:
 *
 *   socket.emit('join-event', '<eventId>')
 *
 * The announcement controller then broadcasts to exactly one room,
 * so only clients watching that event receive the announcement.
 */
const { Server } = require('socket.io');

let io = null;

// a valid room name must look like a MongoDB ObjectId (24 hex characters)
function isValidEventId(value) {
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*' }, // open for the demo frontend / Postman / tests
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join-event', (eventId) => {
      if (!isValidEventId(eventId)) {
        // tell the client their request was ignored
        socket.emit('error-message', 'Invalid event id');
        return;
      }
      socket.join(eventId);
      console.log(`Socket ${socket.id} joined event room: ${eventId}`);
      // small confirmation so clients know joining worked
      socket.emit('joined-event', eventId);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

// used by controllers that need to broadcast
function getIO() {
  if (!io) {
    throw new Error('Socket.io is not initialized yet');
  }
  return io;
}

module.exports = { initSocket, getIO };
