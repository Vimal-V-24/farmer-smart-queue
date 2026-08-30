require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./services/socket');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
initSocket(server, process.env.CLIENT_URL || 'http://localhost:5173');

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`[Server] Farmer Smart Queue API listening on port ${PORT}`);
  });
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});
