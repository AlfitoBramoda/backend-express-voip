const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();

// Allow frontend hosted at dev-group2.web.id to access the backend
app.use(cors({
  origin: 'https://dev-group2.web.id',
  methods: ['GET', 'POST'],
  credentials: true
}));

// Create HTTP server (Railway will provide HTTPS automatically)
const server = http.createServer(app);

// Create Socket.IO server and allow CORS
const io = new Server(server, {
  cors: {
    origin: 'https://dev-group2.web.id',
    methods: ['GET', 'POST']
  }
});

// In-memory store for connected users
const connectedUsers = new Map();

io.on('connection', socket => {
  console.log(`✅ User connected: ${socket.id} | Total users: ${connectedUsers.size + 1}`);
  connectedUsers.set(socket.id, { socketId: socket.id, connected: true, connectedAt: new Date() });

  socket.on('call-user', data => {
    if (connectedUsers.has(data.to)) {
      io.to(data.to).emit('call-made', {
        offer: data.offer,
        from: socket.id
      });
    } else {
      socket.emit('call-error', { message: 'User not found or offline' });
    }
  });

  socket.on('make-answer', data => {
    if (connectedUsers.has(data.to)) {
      io.to(data.to).emit('answer-made', {
        answer: data.answer,
        from: socket.id
      });
    }
  });

  socket.on('ice-candidate', data => {
    if (connectedUsers.has(data.to)) {
      io.to(data.to).emit('ice-candidate', {
        candidate: data.candidate,
        from: socket.id
      });
    }
  });

  socket.on('update-mic-status', ({ to, isMicOn }) => {
    if (connectedUsers.has(to)) {
      io.to(to).emit('update-mic-status', { isMicOn });
    }
  });

  socket.on('end-call', ({ to }) => {
    if (connectedUsers.has(to)) {
      io.to(to).emit('call-ended');
    }
  });

  socket.on('call-rejected', ({ to }) => {
    if (connectedUsers.has(to)) {
      io.to(to).emit('call-rejected');
    }
  });

  socket.on('send-message', ({ to, message, timestamp }) => {
    if (connectedUsers.has(to)) {
      io.to(to).emit('receive-message', {
        from: socket.id,
        message,
        timestamp
      });
    }
  });

  socket.on('typing', ({ to, isTyping }) => {
    if (connectedUsers.has(to)) {
      io.to(to).emit('user-typing', { isTyping });
    }
  });

  socket.on('disconnect', () => {
    connectedUsers.delete(socket.id);
    console.log(`❌ User disconnected: ${socket.id} | Remaining users: ${connectedUsers.size}`);
  });
});

// Railway will automatically set PORT
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
