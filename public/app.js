const socket = io();
let currentNickname = '';

const nicknameModal = document.getElementById('nickname-modal');
const nicknameInput = document.getElementById('nickname-input');
const nicknameBtn = document.getElementById('nickname-btn');
const nicknameError = document.getElementById('nickname-error');

const chatContainer = document.getElementById('chat-container');
const messagesContainer = document.getElementById('messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const onlineUsersContainer = document.getElementById('online-users');

function getAvatarLetter(name) {
  return name.charAt(0).toUpperCase();
}

function addMessage(message, isOwn = false, isSystem = false) {
  const messageDiv = document.createElement('div');
  
  if (isSystem) {
    messageDiv.className = 'system-message';
    messageDiv.innerHTML = `<span>${message}</span>`;
  } else {
    messageDiv.className = `message ${isOwn ? 'own' : 'other'}`;
    messageDiv.innerHTML = `
      <div class="message-content">${escapeHtml(message.text)}</div>
      <div class="message-info">${message.nickname} · ${message.time}</div>
    `;
  }
  
  messagesContainer.appendChild(messageDiv);
  scrollToBottom();
}

function updateOnlineUsers(users) {
  onlineUsersContainer.innerHTML = '';
  
  users.forEach(user => {
    const userItem = document.createElement('div');
    userItem.className = 'user-item';
    userItem.innerHTML = `
      <div class="user-avatar">${getAvatarLetter(user)}</div>
      <div class="user-name">${escapeHtml(user)}</div>
    `;
    onlineUsersContainer.appendChild(userItem);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function joinChat(nickname) {
  socket.emit('check nickname', nickname, (response) => {
    if (response.success) {
      currentNickname = response.nickname;
      nicknameModal.classList.add('hidden');
      chatContainer.classList.remove('hidden');
      
      response.recentMessages.forEach(msg => {
        const isOwn = msg.nickname === currentNickname;
        addMessage(msg, isOwn);
      });
      
      updateOnlineUsers(response.onlineUsers);
      
      messageInput.focus();
    } else {
      nicknameError.textContent = response.message;
    }
  });
}

function sendMessage() {
  const text = messageInput.value.trim();
  if (text && currentNickname) {
    socket.emit('chat message', { text: text });
    messageInput.value = '';
  }
  messageInput.focus();
}

nicknameBtn.addEventListener('click', () => {
  const nickname = nicknameInput.value;
  if (nickname) {
    joinChat(nickname);
  }
});

nicknameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const nickname = nicknameInput.value;
    if (nickname) {
      joinChat(nickname);
    }
  }
});

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

socket.on('chat message', (message) => {
  const isOwn = message.nickname === currentNickname;
  addMessage(message, isOwn);
});

socket.on('user joined', (data) => {
  const message = `${data.nickname} 加入了聊天室`;
  addMessage(message, false, true);
  updateOnlineUsers(data.onlineUsers);
});

socket.on('user left', (data) => {
  const message = `${data.nickname} 离开了聊天室`;
  addMessage(message, false, true);
  updateOnlineUsers(data.onlineUsers);
});

window.addEventListener('DOMContentLoaded', () => {
  nicknameInput.focus();
});
