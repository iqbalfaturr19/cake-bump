const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.static(path.join(__dirname, 'public')));

// Penyimpanan room di memori
const rooms = new Map();

const AVATARS = [
  { name: 'Donat',     emoji: '🍩', color: '#D97706' },
  { name: 'Cupcake',   emoji: '🧁', color: '#EC4899' },
  { name: 'Puding',    emoji: '🍮', color: '#F59E0B' },
  { name: 'Kue Cubit', emoji: '🥞', color: '#10B981' },
  { name: 'Bolu',      emoji: '🍰', color: '#06B6D4' },
  { name: 'Biskuit',   emoji: '🍪', color: '#8B5CF6' },
  { name: 'Stroberi',  emoji: '🍓', color: '#FF4D6D' },
  { name: 'Es Krim',   emoji: '🍨', color: '#3A86FF' }
];

// Generate kode room 4 huruf (tanpa huruf mirip seperti I, O)
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  do {
    code = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (rooms.has(code));
  return code;
}

io.on('connection', (socket) => {
  // 1. Layar Utama membuat Room
  socket.on('host:create_room', () => {
    const code = generateRoomCode();
    rooms.set(code, {
      code,
      hostId: socket.id,
      state: 'LOBBY',
      players: new Map()
    });

    socket.join(code);
    socket.data.role = 'HOST';
    socket.data.roomCode = code;

    socket.emit('room:created', { code });
    console.log(`[ROOM CREATED] ${code}`);
  });

  // 2. Pemain bergabung lewat Browser HP
  socket.on('player:join', ({ code, name, avatar }) => {
    const roomCode = (code || '').toUpperCase().trim();
    const room = rooms.get(roomCode);

    if (!room) {
      return socket.emit('join:error', 'Kode room tidak ditemukan.');
    }
    if (room.players.size >= 8) {
      return socket.emit('join:error', 'Room sudah penuh (maksimal 8 pemain).');
    }

    const fallbackAvatar = AVATARS[room.players.size % AVATARS.length];
    const chosenAvatar = (avatar && avatar.emoji && avatar.color)
      ? {
          name: String(avatar.name || 'Kue').slice(0, 12),
          emoji: String(avatar.emoji).slice(0, 4),
          color: String(avatar.color).slice(0, 16)
        }
      : fallbackAvatar;

    const cleanName = (name || chosenAvatar.name).trim().slice(0, 12);
    const isVip = room.players.size === 0; // Pemain pertama otomatis jadi VIP

    const playerData = {
      id: socket.id,
      name: cleanName,
      avatar: chosenAvatar,
      isVip
    };

    room.players.set(socket.id, playerData);
    socket.join(roomCode);
    socket.data.role = 'PLAYER';
    socket.data.roomCode = roomCode;

    socket.emit('join:success', { roomCode, player: playerData });
    io.to(room.hostId).emit('host:players_updated', [...room.players.values()]);
    console.log(`[JOIN] ${playerData.name} (${chosenAvatar.emoji}) -> ${roomCode}`);
  });

  // 2b. Pemain mengganti avatar saat di lobi (tap badge di header HP)
  socket.on('player:update_avatar', ({ avatar }) => {
    const roomCode = socket.data.roomCode;
    const room = rooms.get(roomCode);
    if (!room || !avatar || !avatar.emoji || !avatar.color) return;

    const player = room.players.get(socket.id);
    if (!player) return;

    player.avatar = {
      name: String(avatar.name || 'Kue').slice(0, 12),
      emoji: String(avatar.emoji).slice(0, 4),
      color: String(avatar.color).slice(0, 16)
    };

    io.to(room.hostId).emit('host:players_updated', [...room.players.values()]);
  });

  // 3. VIP menekan tombol Mulai / Main Lagi dari HP
  socket.on('player:command', ({ command }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player || !player.isVip) return;

    io.to(room.hostId).emit('host:command', { command });
  });

  // 4. Relay input analog & tombol dari HP ke layar utama
  socket.on('player:input', (input) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;

    io.to(room.hostId).volatile.emit('host:player_input', {
      playerId: socket.id,
      ...input
    });
  });

  // 5. Layar utama mengirim feedback ke HP pemain tertentu (getar, status hantu, item)
  socket.on('host:player_state', ({ targetId, payload }) => {
    io.to(targetId).emit('controller:state_update', payload);
  });

  // 6. Penanganan disconnect
  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;

    if (socket.data.role === 'HOST') {
      io.to(code).emit('room:closed', 'Layar utama terputus.');
      rooms.delete(code);
      console.log(`[ROOM CLOSED] ${code}`);
    } else if (socket.data.role === 'PLAYER') {
      const wasVip = room.players.get(socket.id)?.isVip;
      room.players.delete(socket.id);

      // Oper status VIP ke pemain berikutnya jika VIP keluar
      if (wasVip && room.players.size > 0) {
        const nextPlayer = room.players.values().next().value;
        nextPlayer.isVip = true;
        io.to(nextPlayer.id).emit('controller:promoted_vip');
      }

      io.to(room.hostId).emit('host:players_updated', [...room.players.values()]);
    }
  });
});

// Helper menampilkan IP lokal Wi-Fi di terminal
function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return 'localhost';
}

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIP();
  console.log(`\n🎉 Server Senggol Pesta aktif!`);
  console.log(`📺 Buka di Layar Utama : http://localhost:${PORT}`);
  console.log(`📱 Buka di Browser HP  : http://${ip}:${PORT}/play.html\n`);
});