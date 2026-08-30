let ioInstance = null;

function initSocket(server, corsOrigin) {
  const { Server } = require('socket.io');
  ioInstance = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        callback(null, true);
      },
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    // Clients join rooms scoped to what they care about, so broadcasts stay cheap.
    socket.on('joinCentre', (centreId) => socket.join(`centre:${centreId}`));
    socket.on('leaveCentre', (centreId) => socket.leave(`centre:${centreId}`));
    socket.on('joinFarmer', (farmerId) => socket.join(`farmer:${farmerId}`));
    socket.on('joinDisplay', (centreId) => socket.join(`display:${centreId}`));

    socket.on('disconnect', () => {});
  });

  return ioInstance;
}

function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.IO not initialized yet');
  }
  return ioInstance;
}

/** Emit the standard set of real-time events for a centre after any queue mutation. */
function emitQueueUpdated(centreId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`centre:${centreId}`).emit('queueUpdated', payload);
  ioInstance.to(`display:${centreId}`).emit('queueUpdated', payload);
}

function emitTokenCalled(centreId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`centre:${centreId}`).emit('tokenCalled', payload);
  ioInstance.to(`display:${centreId}`).emit('tokenCalled', payload);
}

function emitEtaUpdated(centreId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`centre:${centreId}`).emit('etaUpdated', payload);
}

function emitCounterUpdated(centreId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`centre:${centreId}`).emit('counterUpdated', payload);
  ioInstance.to(`display:${centreId}`).emit('counterUpdated', payload);
}

function emitCentreCapacityUpdated(centreId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`centre:${centreId}`).emit('centreCapacityUpdated', payload);
}

function emitProcurementUpdated(farmerId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`farmer:${farmerId}`).emit('procurementUpdated', payload);
}

function emitPaymentUpdated(farmerId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`farmer:${farmerId}`).emit('paymentUpdated', payload);
}

module.exports = {
  initSocket,
  getIO,
  emitQueueUpdated,
  emitTokenCalled,
  emitEtaUpdated,
  emitCounterUpdated,
  emitCentreCapacityUpdated,
  emitProcurementUpdated,
  emitPaymentUpdated,
};
