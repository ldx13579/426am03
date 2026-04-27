const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const onlineUsers = new Map();
const messageHistory = [];
const MAX_HISTORY = 50;
const MAX_RECENT = 20;

function formatTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function getOnlineUserList() {
  return Array.from(onlineUsers.values());
}

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('check nickname', (nickname, callback) => {
    if (!nickname || nickname.trim() === '') {
      callback({ success: false, message: '昵称不能为空' });
      return;
    }

    const trimmedNickname = nickname.trim();
    
    if (getOnlineUserList().includes(trimmedNickname)) {
      callback({ success: false, message: '该昵称已被使用，请换一个' });
      return;
    }

    onlineUsers.set(socket.id, trimmedNickname);
    
    const recentMessages = messageHistory.slice(-MAX_RECENT);
    
    callback({ 
      success: true, 
      nickname: trimmedNickname,
      recentMessages: recentMessages,
      onlineUsers: getOnlineUserList()
    });

    io.emit('user joined', {
      nickname: trimmedNickname,
      time: formatTime(),
      onlineUsers: getOnlineUserList()
    });
  });

  socket.on('chat message', (msg) => {
    const nickname = onlineUsers.get(socket.id);
    if (!nickname) return;

    const message = {
      id: Date.now(),
      nickname: nickname,
      text: msg.text,
      time: formatTime()
    };

    messageHistory.push(message);
    if (messageHistory.length > MAX_HISTORY) {
      messageHistory.shift();
    }

    io.emit('chat message', message);
  });

  socket.on('disconnect', () => {
    const nickname = onlineUsers.get(socket.id);
    if (nickname) {
      onlineUsers.delete(socket.id);
      
      io.emit('user left', {
        nickname: nickname,
        time: formatTime(),
        onlineUsers: getOnlineUserList()
      });
    }
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});
