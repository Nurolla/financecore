const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3002"],
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 8085;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'notification-service',
    version: '1.0.0',
    timestamp: Date.now()
  });
});

// Basic notification endpoints
app.get('/api/v1/notifications', (req, res) => {
  res.json({
    message: 'Notification service is running',
    data: []
  });
});

app.post('/api/v1/notifications', (req, res) => {
  const { userId, type, title, message } = req.body;
  
  // Emit real-time notification
  io.emit(`user_${userId}`, {
    type,
    title,
    message,
    timestamp: Date.now()
  });
  
  res.status(201).json({
    message: 'Notification sent successfully',
    id: 'notif_' + Date.now()
  });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their notification room`);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Notification Service listening on port ${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
});