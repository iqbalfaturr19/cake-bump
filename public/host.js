document.addEventListener('DOMContentLoaded', () => {
    const socket = io();
    const lobbyScreen = document.getElementById('lobby-screen');
    const roomCodeDisplay = document.getElementById('room-code-display');
    const qrCodeImg = document.getElementById('qr-code-img');
    const playersListEl = document.getElementById('players-list');
    const playerCountEl = document.getElementById('player-count');
    const startBtn = document.getElementById('start-btn');
    const addBotBtn = document.getElementById('add-bot-btn');
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const gameHud = document.getElementById('game-hud');
    const hudTimer = document.getElementById('hud-timer');
    const hudStatus = document.getElementById('hud-status');
    const podiumScreen = document.getElementById('podium-screen');
    const winnerAvatar = document.getElementById('winner-avatar');
    const winnerName = document.getElementById('winner-name');
    const winnerTitleBadge = document.getElementById('winner-title-badge');

    let roomCode = '';
    let humanPlayers = [];
    let aiBots = [];
    let players = new Map();
    let gameState = 'LOBBY';
    let roundTimer = 60;
    let timerInterval = null;
    let giftTimer = null;
    let audioCtx = null;
    let bgmMuted = false;

    // Efek visual pesta
    let screenShake = 0;
    let particles = [];
    let windWaves = [];
    let floatingTexts = [];
    let sprinkles = [];
    let giftBox = null;

    const BOT_PRESETS = [
        { name: 'Donat Coklat', emoji: '🍩', color: '#D97706' },
        { name: 'Cupcake Berry', emoji: '🧁', color: '#EC4899' },
        { name: 'Puding Madu', emoji: '🍮', color: '#F59E0B' },
        { name: 'Kue Cubit', emoji: '🥞', color: '#10B981' },
        { name: 'Bolu Pandan', emoji: '🍰', color: '#06B6D4' },
        { name: 'Biskuit Choco', emoji: '🍪', color: '#8B5CF6' }
    ];

    function initAudio() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
    }

    function playSound(type) {
        try {
            initAudio();
            if (!audioCtx || audioCtx.state !== 'running') return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            const now = audioCtx.currentTime;

            if (type === 'bump') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
                gain.gain.setValueAtTime(0.45, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.16);
                osc.start(now); osc.stop(now + 0.16);
            } else if (type === 'dash') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(320, now);
                osc.frequency.exponentialRampToValueAtTime(680, now + 0.18);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.18);
                osc.start(now); osc.stop(now + 0.18);
            } else if (type === 'item') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523, now);
                osc.frequency.setValueAtTime(784, now + 0.08);
                osc.frequency.setValueAtTime(1046, now + 0.16);
                gain.gain.setValueAtTime(0.35, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.28);
                osc.start(now); osc.stop(now + 0.28);
            } else if (type === 'out') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
                gain.gain.setValueAtTime(0.45, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.45);
                osc.start(now); osc.stop(now + 0.45);
            } else if (type === 'pop') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(720, now + 0.09);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.09);
                osc.start(now); osc.stop(now + 0.09);
            }
        } catch (e) {}
    }

    // --- DYNAMIC PARTY BGM & LOBBY BGM (WEB AUDIO SYNTH) ---
    let bgmPlaying = false;
    let bgmStep = 0;
    let bgmTimeout = null;
    let isHurryUp = false;

    let lobbyBgmPlaying = false;
    let lobbyBgmStep = 0;
    let lobbyBgmTimeout = null;

    const LOBBY_MELODY = [
        523.25, 659.25, 783.99, 659.25,
        880.00, 783.99, 659.25, 587.33,
        698.46, 880.00, 783.99, 659.25,
        587.33, 659.25, 523.25, 0
    ];
    const LOBBY_BASS = [
        130.81, 0, 130.81, 0,
        164.81, 0, 196.00, 0,
        174.61, 0, 174.61, 0,
        196.00, 0, 130.81, 0
    ];

    const BGM_MELODY = [
        523.25, 0, 659.25, 523.25, 783.99, 0, 659.25, 0,
        698.46, 0, 880.00, 698.46, 783.99, 659.25, 587.33, 0,
        523.25, 587.33, 659.25, 783.99, 880.00, 0, 659.25, 523.25,
        587.33, 0, 659.25, 587.33, 523.25, 0, 0, 0
    ];
    const BGM_BASS = [
        130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0,
        174.61, 0, 220.00, 0, 196.00, 0, 246.94, 0,
        130.81, 0, 196.00, 0, 220.00, 0, 164.81, 0,
        196.00, 0, 146.83, 0, 130.81, 196.00, 130.81, 0
    ];

    function playSynthNote(freq, duration, waveType, volume) {
        if (bgmMuted) return;
        try {
            initAudio();
            if (!audioCtx || audioCtx.state !== 'running') return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = waveType;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(volume, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {}
    }

    function playLobbyBgmStep(step) {
        if (bgmMuted || gameState !== 'LOBBY') return;
        const melFreq = LOBBY_MELODY[step];
        const bassFreq = LOBBY_BASS[step];
        if (melFreq > 0) {
            playSynthNote(melFreq, 0.2, 'triangle', 0.06);
            playSynthNote(melFreq * 2, 0.12, 'sine', 0.015);
        }
        if (bassFreq > 0) {
            playSynthNote(bassFreq, 0.3, 'sine', 0.075);
        }
    }

    function scheduleNextLobbyBgmStep() {
        if (!lobbyBgmPlaying || gameState !== 'LOBBY') return;
        playLobbyBgmStep(lobbyBgmStep);
        lobbyBgmStep = (lobbyBgmStep + 1) % LOBBY_MELODY.length;
        lobbyBgmTimeout = setTimeout(scheduleNextLobbyBgmStep, 240);
    }

    function startLobbyBgm() {
        stopLobbyBgm();
        if (gameState !== 'LOBBY') return;
        lobbyBgmPlaying = true;
        lobbyBgmStep = 0;
        scheduleNextLobbyBgmStep();
    }

    function stopLobbyBgm() {
        lobbyBgmPlaying = false;
        if (lobbyBgmTimeout) clearTimeout(lobbyBgmTimeout);
        lobbyBgmTimeout = null;
    }

    function playBgmStep(step) {
        const pitchMult = isHurryUp ? 1.05946 : 1.0;
        const melFreq = BGM_MELODY[step];
        const bassFreq = BGM_BASS[step];
        if (melFreq > 0) playSynthNote(melFreq * pitchMult, 0.16, 'sine', 0.07);
        if (bassFreq > 0) playSynthNote(bassFreq * pitchMult, 0.18, 'triangle', 0.08);
    }

    function scheduleNextBgmStep() {
        if (!bgmPlaying) return;
        playBgmStep(bgmStep);
        bgmStep = (bgmStep + 1) % BGM_MELODY.length;
        const bpm = isHurryUp ? 176 : 134;
        const stepMs = (60 / bpm / 2) * 1000;
        bgmTimeout = setTimeout(scheduleNextBgmStep, stepMs);
    }

    function startBgm() {
        stopBgm();
        bgmPlaying = true;
        bgmStep = 0;
        isHurryUp = false;
        scheduleNextBgmStep();
    }

    function stopBgm() {
        bgmPlaying = false;
        if (bgmTimeout) clearTimeout(bgmTimeout);
        bgmTimeout = null;
    }

    function playVictoryFanfare() {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
            setTimeout(() => playSynthNote(freq, 0.35, 'triangle', 0.12), idx * 110);
        });
    }

    // Tombol Mute/Unmute BGM mengambang di pojok layar
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.textContent = '🔊 BGM';
    muteBtn.style.cssText = 'position:fixed; bottom:16px; right:16px; z-index:50; background:#FFFFFF; color:#3D2314; border:3px solid #FF8FA3; border-bottom-width:5px; border-radius:14px; padding:6px 14px; font-family:Fredoka,sans-serif; font-weight:700; font-size:0.9rem; cursor:pointer; box-shadow:0 4px 12px rgba(61,35,20,0.12);';
    muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        initAudio();
        bgmMuted = !bgmMuted;
        muteBtn.textContent = bgmMuted ? '🔇 MUTE' : '🔊 BGM';
        muteBtn.style.opacity = bgmMuted ? '0.65' : '1';
        if (!bgmMuted && gameState === 'LOBBY' && !lobbyBgmPlaying) {
            startLobbyBgm();
        }
    });
    document.body.appendChild(muteBtn);

    // Nyalakan BGM lobi saat user pertama kali klik/tekan tombol di lobi
    ['click', 'keydown'].forEach(evt => {
        document.addEventListener(evt, () => {
            initAudio();
            if (gameState === 'LOBBY' && !lobbyBgmPlaying && !bgmMuted) {
                startLobbyBgm();
            }
        });
    });

    let table = { x: window.innerWidth / 2, y: window.innerHeight / 2, radius: 260 };
    let bumpers = [];

    function generateSprinkles() {
        const colors = ['#FF006E', '#3A86FF', '#FFBE0B', '#06D6A0', '#8338EC', '#FF5400'];
        sprinkles = [];
        for (let i = 0; i < 65; i++) {
            const r = Math.sqrt(Math.random()) * 0.85;
            const theta = Math.random() * Math.PI * 2;
            sprinkles.push({
                rx: Math.cos(theta) * r,
                ry: Math.sin(theta) * r,
                angle: Math.random() * Math.PI,
                color: colors[i % colors.length]
            });
        }
    }
    generateSprinkles();

    function updateTableDimensions() {
        table.x = canvas.width / 2;
        table.y = canvas.height / 2;
        table.radius = Math.min(canvas.width, canvas.height) * 0.38;
    }

    function resetBumpers() {
        updateTableDimensions();
        const offset = table.radius * 0.28;
        bumpers = [
            { x: table.x - offset, y: table.y - offset * 0.6, vx: 1.4, vy: 1.1, radius: 26, color: '#06D6A0' },
            { x: table.x + offset, y: table.y + offset * 0.6, vx: -1.4, vy: -1.1, radius: 26, color: '#3A86FF' }
        ];
    }

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        updateTableDimensions();
        if (bumpers.length === 0) resetBumpers();
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function syncLobbyPlayers() {
        const combined = [...humanPlayers, ...aiBots];
        const prevMap = new Map(players);
        players.clear();

        combined.forEach(p => {
            const existing = prevMap.get(p.id);
            players.set(p.id, {
                ...p,
                x: existing ? existing.x : table.x,
                y: existing ? existing.y : table.y,
                vx: 0, vy: 0, inputX: 0, inputY: 0,
                lastAngle: 0, ghostAngle: Math.random() * Math.PI * 2,
                radius: 28, status: 'ACTIVE', fallProgress: 0,
                dashCooldown: 0, aiThinkTimer: Math.random() * 20,
                item: null, itemTimer: 0,
                heldItem: null, attachedBomb: null,
                squashX: 1, squashY: 1, collisions: 0
            });
        });

        playersListEl.innerHTML = '';
        playerCountEl.textContent = `${combined.length} Pemain`;

        if (combined.length === 0) {
            playersListEl.innerHTML = `<div style="text-align:center; color:#6B4226; opacity:0.6; margin-top:2rem; font-size:0.95rem;">Scan QR di samping pakai HP,<br>atau klik <b>+ Tambah Bot AI</b>!</div>`;
            return;
        }

        combined.forEach(p => {
            const itemEl = document.createElement('div');
            itemEl.style.cssText = `display:flex; align-items:center; justify-content:space-between; background:#FFFFFF; padding:0.65rem 1rem; border-radius:16px; border:2px solid #FDE2E4; border-left:6px solid ${p.avatar?.color || '#FF4D6D'}; box-shadow:0 4px 10px rgba(61,35,20,0.05);`;
            itemEl.innerHTML = `
                <div style="display:flex; align-items:center; gap:0.75rem;">
                    <div style="width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:1.3rem; background:${p.avatar?.color || '#FF8FA3'}; color:#FFF; box-shadow:inset 0 -2px 0 rgba(0,0,0,0.15);">${p.avatar?.emoji || '🍩'}</div>
                    <div style="display:flex; flex-direction:column;">
                        <span style="font-weight:700; font-size:1rem; color:#3D2314;">${escapeHtml(p.name)}</span>
                        ${p.isVip ? '<span style="font-size:0.72rem; color:#FF4D6D; font-weight:700;">👑 VIP Host</span>' : (p.isBot ? '<span style="font-size:0.72rem; color:#3A86FF; font-weight:700;">🤖 Bot AI</span>' : '<span style="font-size:0.72rem; color:#06D6A0; font-weight:700;">📱 Siap Main</span>')}
                    </div>
                </div>
            `;
            playersListEl.appendChild(itemEl);
        });
    }

    socket.emit('host:create_room');

    socket.on('room:created', ({ code }) => {
        roomCode = code;
        roomCodeDisplay.textContent = code;
        const joinUrl = `${window.location.origin}/play.html?room=${code}`;
        qrCodeImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&color=3D2314&bgcolor=FFFFFF&data=${encodeURIComponent(joinUrl)}`;
        syncLobbyPlayers();
    });

    socket.on('host:players_updated', (serverPlayers) => {
        humanPlayers = serverPlayers || [];
        syncLobbyPlayers();
    });

    if (addBotBtn) {
        addBotBtn.addEventListener('click', () => {
            if (humanPlayers.length + aiBots.length >= 8) return;
            const preset = BOT_PRESETS[aiBots.length % BOT_PRESETS.length];
            const botNum = aiBots.length + 1;
            aiBots.push({
                id: `bot-${Date.now()}-${botNum}`,
                name: `${preset.name}`,
                avatar: { emoji: preset.emoji, color: preset.color },
                isVip: false,
                isBot: true
            });
            playSound('pop');
            syncLobbyPlayers();
        });
    }

    socket.on('host:command', (data) => {
        if (data && data.command === 'START_GAME') startGame();
    });

    startBtn.addEventListener('click', () => startGame());

    function spawnGiftBox() {
        updateTableDimensions();
        const r = Math.random() * (table.radius * 0.65);
        const theta = Math.random() * Math.PI * 2;
        // const types = ['BOMB'];
        const types = ['GIANT', 'SPEED', 'BOMB'];
        giftBox = {
            x: table.x + Math.cos(theta) * r,
            y: table.y + Math.sin(theta) * r,
            type: types[Math.floor(Math.random() * types.length)],
            radius: 24
        };
    }

    function addConfetti(x, y, color = '#FF4D6D', count = 16) {
        const palette = [color, '#FFBE0B', '#3A86FF', '#06D6A0', '#FFFFFF'];
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 2;
            particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: palette[i % palette.length],
                radius: Math.random() * 5 + 3,
                life: 1.0,
                decay: Math.random() * 0.03 + 0.02
            });
        }
    }

    function addComicPopup(x, y, text, color = '#FF4D6D') {
        floatingTexts.push({
            x, y: y - 15,
            text,
            color,
            life: 1.0,
            vy: -1.6
        });
    }

    function startGame() {
        // Jika belum ada pemain & bot sama sekali, otomatis tambah 2 bot agar langsung seru
        if (humanPlayers.length + aiBots.length === 0) {
            aiBots.push(
                { id: 'bot-auto-1', name: 'Donat Coklat', avatar: { emoji: '🍩', color: '#D97706' }, isBot: true },
                { id: 'bot-auto-2', name: 'Cupcake Berry', avatar: { emoji: '🧁', color: '#EC4899' }, isBot: true }
            );
            syncLobbyPlayers();
        } else if (humanPlayers.length === 1 && aiBots.length === 0) {
            // Jika cuma 1 HP yang join tanpa bot, beri 1 bot lawan otomatis
            aiBots.push({ id: 'bot-auto-1', name: 'Cupcake Berry', avatar: { emoji: '🧁', color: '#EC4899' }, isBot: true });
            syncLobbyPlayers();
        }

        gameState = 'PLAYING';
        stopLobbyBgm();
        lobbyScreen.classList.add('hidden');
        lobbyScreen.style.display = 'none';

        podiumScreen.style.opacity = '0';
        podiumScreen.style.pointerEvents = 'none';
        gameHud.style.display = 'flex';
        if (hudStatus) hudStatus.textContent = 'Senggol lawan keluar meja kue!';

        updateTableDimensions();
        resetBumpers();
        particles = [];
        windWaves = [];
        floatingTexts = [];
        screenShake = 0;

        let i = 0;
        const count = players.size;
        players.forEach(p => {
            const angle = (i / count) * Math.PI * 2;
            const dist = table.radius * 0.52;
            p.x = table.x + Math.cos(angle) * dist;
            p.y = table.y + Math.sin(angle) * dist;
            p.vx = 0; p.vy = 0; p.inputX = 0; p.inputY = 0;
            p.lastAngle = angle + Math.PI;
            p.ghostAngle = angle;
            p.status = 'ACTIVE';
            p.fallProgress = 0;
            p.dashCooldown = 0;
            p.item = null; p.itemTimer = 0;
            p.heldItem = null; p.attachedBomb = null;
            p.squashX = 1; p.squashY = 1;
            p.collisions = 0;

            if (!p.isBot) {
                socket.emit('host:player_state', {
                    targetId: p.id,
                    payload: { status: 'ACTIVE', item: null, vibrateMs: 100 }
                });
            }
            i++;
        });

        roundTimer = 60;
        isHurryUp = false;
        hudTimer.textContent = roundTimer;
        hudTimer.style.color = '#3D2314';
        startBgm();

        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            roundTimer--;
            hudTimer.textContent = roundTimer;

            if (roundTimer === 10 && !isHurryUp) {
                isHurryUp = true;
                hudTimer.style.color = '#FF4D6D';
                if (hudStatus) hudStatus.textContent = '⚡ 10 DETIK TERAKHIR! NGEBUT! ⚡';
                addComicPopup(table.x, table.y - 40, 'WAKTU MAU HABIS!', '#FF4D6D');
            }

            if (roundTimer <= 0) endGame();
        }, 1000);

        if (giftTimer) clearInterval(giftTimer);
        spawnGiftBox();
        giftTimer = setInterval(() => spawnGiftBox(), 9000);
    }

    socket.on('host:player_input', (input) => {
        if (gameState !== 'PLAYING') return;
        const player = players.get(input.playerId);
        if (!player || player.isBot) return;

        player.inputX = input.moveX || 0;
        player.inputY = input.moveY || 0;

        if (Math.hypot(player.inputX, player.inputY) > 0.1) {
            player.lastAngle = Math.atan2(player.inputY, player.inputX);
        }

        if (player.status === 'ACTIVE' && input.item && player.heldItem === 'BOMB') {
            useBombItem(player);
        }

        if (player.status === 'ACTIVE' && input.dash && player.dashCooldown <= 0) {
            triggerPlayerDash(player);
        } else if (player.status === 'GHOST' && input.dash && player.dashCooldown <= 0) {
            triggerGhostWind(player);
        }
    });

    function triggerPlayerDash(p) {
        playSound('dash');
        const dashPower = p.item === 'GIANT' ? 23 : 16;
        p.vx += Math.cos(p.lastAngle) * dashPower;
        p.vy += Math.sin(p.lastAngle) * dashPower;
        p.dashCooldown = 70;
        p.squashX = 1.45;
        p.squashY = 0.6;
        addConfetti(p.x - Math.cos(p.lastAngle) * 18, p.y - Math.sin(p.lastAngle) * 18, '#FFBE0B', 6);
    }

    function triggerGhostWind(p) {
        playSound('dash');
        p.dashCooldown = 55;
        const angle = Math.atan2(table.y - p.y, table.x - p.x);
        windWaves.push({
            x: p.x, y: p.y, angle, radius: 14,
            maxRadius: table.radius * 1.15, playerId: p.id
        });
        addComicPopup(p.x, p.y, 'WUUUSH!', '#3A86FF');
    }

    function useBombItem(thrower) {
        thrower.heldItem = null;
        if (!thrower.isBot) {
            socket.emit('host:player_state', {
                targetId: thrower.id,
                payload: { item: null, vibrateMs: 80 }
            });
        }

        // Cari musuh aktif terdekat dari pengguna item
        let target = null;
        let minDist = Infinity;
        players.forEach(other => {
            if (other.id !== thrower.id && other.status === 'ACTIVE') {
                const d = Math.hypot(other.x - thrower.x, other.y - thrower.y);
                if (d < minDist) {
                    minDist = d;
                    target = other;
                }
            }
        });

        if (!target) target = thrower;

        target.attachedBomb = { timer: 120, maxTimer: 120 }; // 120 frame = 2 detik (60 FPS)
        playSound('pop');
        addComicPopup(target.x, target.y, 'BOM NEMPEL!', '#3D2314');
        if (!target.isBot) {
            socket.emit('host:player_state', {
                targetId: target.id,
                payload: { vibrateMs: 180 }
            });
        }
    }

    function updateBotAI(bot) {
        bot.aiThinkTimer--;

        if (bot.status === 'GHOST') {
            bot.ghostAngle += 0.02;
            if (bot.aiThinkTimer <= 0) {
                bot.aiThinkTimer = 25 + Math.floor(Math.random() * 20);
                if (bot.dashCooldown <= 0 && Math.random() < 0.2) {
                    triggerGhostWind(bot);
                }
            }
            return;
        }

        if (bot.status !== 'ACTIVE') return;

        // Bot mikir tiap ~0.35 - 0.55 detik (tidak 60fps aimbot lagi)
        if (bot.aiThinkTimer > 0) return;
        bot.aiThinkTimer = 20 + Math.floor(Math.random() * 15);

        const distFromCenter = Math.hypot(bot.x - table.x, bot.y - table.y);

        // Baru panik balik ke tengah kalau sudah mepet pinggiran krim (84% radius)
        if (distFromCenter > table.radius * 0.84) {
            const jitter = (Math.random() - 0.5) * 0.5;
            const toCenter = Math.atan2(table.y - bot.y, table.x - bot.x) + jitter;
            bot.inputX = Math.cos(toCenter) * 0.75;
            bot.inputY = Math.sin(toCenter) * 0.75;
            bot.lastAngle = toCenter;
            return;
        }

        // 35% kesempatan bot cuma jalan santai / bingung
        if (Math.random() < 0.35) {
            const randomAngle = Math.random() * Math.PI * 2;
            bot.inputX = Math.cos(randomAngle) * 0.5;
            bot.inputY = Math.sin(randomAngle) * 0.5;
            bot.lastAngle = randomAngle;
            return;
        }

        let targetX = table.x;
        let targetY = table.y;
        let targetPlayer = null;
        let minDist = Infinity;

        players.forEach(other => {
            if (other.id !== bot.id && other.status === 'ACTIVE') {
                const d = Math.hypot(other.x - bot.x, other.y - bot.y);
                if (d < minDist) {
                    minDist = d;
                    targetPlayer = other;
                }
            }
        });

        if (giftBox && Math.hypot(giftBox.x - bot.x, giftBox.y - bot.y) < 150) {
            targetX = giftBox.x;
            targetY = giftBox.y;
        } else if (targetPlayer) {
            targetX = targetPlayer.x;
            targetY = targetPlayer.y;
        }

        // Kasih meleset ±25 derajat biar dash-nya kadang bablas keluar meja sendiri
        const aimError = (Math.random() - 0.5) * 0.85;
        const angle = Math.atan2(targetY - bot.y, targetX - bot.x) + aimError;
        bot.inputX = Math.cos(angle) * 0.62;
        bot.inputY = Math.sin(angle) * 0.62;
        bot.lastAngle = angle;

        // Peluang dash lebih santai (25% tiap mikir, bukan tiap frame)
        if (targetPlayer && minDist < 115 && bot.dashCooldown <= 0 && Math.random() < 0.25) {
            triggerPlayerDash(bot);
        }

        if (bot.heldItem === 'BOMB' && targetPlayer && minDist < 180) useBombItem(bot);
    }

    function gameLoop() {
        if (gameState === 'PLAYING') {
            updateGame();
            renderGame();
        }
        requestAnimationFrame(gameLoop);
    }
    requestAnimationFrame(gameLoop);

    function updateGame() {
        updateTableDimensions();
        if (screenShake > 0) screenShake *= 0.85;
        if (screenShake < 0.4) screenShake = 0;

        // Gerak Lilin Bumper di dalam area tengah kue
        const centerDistLimit = table.radius * 0.48;
        bumpers.forEach(b => {
            b.x += b.vx; b.y += b.vy;
            const dx = b.x - table.x;
            const dy = b.y - table.y;
            const dist = Math.hypot(dx, dy);
            if (dist > centerDistLimit - b.radius) {
                const angle = Math.atan2(dy, dx);
                b.x = table.x + Math.cos(angle) * (centerDistLimit - b.radius);
                b.y = table.y + Math.sin(angle) * (centerDistLimit - b.radius);
                b.vx = -Math.cos(angle) * 1.4;
                b.vy = -Math.sin(angle) * 1.4;
            }
        });

        let activeOrFallingCount = 0;
        players.forEach(p => {
            if (p.isBot) updateBotAI(p);
            if (p.dashCooldown > 0) p.dashCooldown--;
            if (p.itemTimer > 0) {
                p.itemTimer--;
                if (p.itemTimer <= 0) {
                    p.item = null;
                    if (!p.isBot) {
                        socket.emit('host:player_state', { targetId: p.id, payload: { item: null } });
                    }
                }
            }

            p.squashX += (1 - p.squashX) * 0.14;
            p.squashY += (1 - p.squashY) * 0.14;
            p.radius = p.item === 'GIANT' ? 44 : 28;

            // Hitung mundur Bom yang menempel di pemain (2 detik)
            if (p.attachedBomb) {
                p.attachedBomb.timer--;
                if (p.attachedBomb.timer <= 0) {
                    p.attachedBomb = null;
                    if (p.status === 'ACTIVE') {
                        playSound('bump');
                        screenShake = 12;

                        // Arah dorong keluar dari pusat meja (fallback ke arah hadap kalau pas di tengah persis)
                        let dx = p.x - table.x;
                        let dy = p.y - table.y;
                        const pushAngle = Math.hypot(dx, dy) > 2
                            ? Math.atan2(dy, dx)
                            : p.lastAngle;

                        // Impuls 11.5 (setara ~8 efektif setelah kena friction 0.90 per frame, setengah dari dash 16)
                        const bombKnock = 14;
                        p.vx = p.vx * 0.4 + Math.cos(pushAngle) * bombKnock;
                        p.vy = p.vy * 0.4 + Math.sin(pushAngle) * bombKnock;

                        p.squashX = 1.5;
                        p.squashY = 0.55;
                        addConfetti(p.x, p.y, '#FF4D6D', 26);
                        addComicPopup(p.x, p.y, 'BOOOOM!', '#FF4D6D');
                        if (!p.isBot) {
                            socket.emit('host:player_state', {
                                targetId: p.id,
                                payload: { vibrateMs: 280 }
                            });
                        }
                    }
                }
            }

            if (p.status === 'ACTIVE') {
                activeOrFallingCount++;
                const accel = p.item === 'SPEED' ? 0.68 : 0.44;
                p.vx += p.inputX * accel;
                p.vy += p.inputY * accel;

                p.x += p.vx; p.y += p.vy;
                p.vx *= 0.90; p.vy *= 0.90;

                const dx = p.x - table.x;
                const dy = p.y - table.y;
                if (Math.hypot(dx, dy) > table.radius - p.radius * 0.35) {
                    // Mulai animasi jatuh berputar!
                    p.status = 'FALLING';
                    p.fallProgress = 0;
                    p.ghostAngle = Math.atan2(dy, dx);
                    playSound('out');
                    screenShake = 9;
                    addConfetti(p.x, p.y, '#FF4D6D', 20);
                    addComicPopup(p.x, p.y, 'BYE-BYE!', '#FF4D6D');
                }

                // Tabrakan dengan Lilin Ulang Tahun
                bumpers.forEach(b => {
                    const bdx = p.x - b.x; const bdy = p.y - b.y;
                    const dist = Math.hypot(bdx, bdy);
                    if (dist < p.radius + b.radius && dist > 0) {
                        playSound('bump');
                        screenShake = 5;
                        const angle = Math.atan2(bdy, bdx);
                        const overlap = (p.radius + b.radius) - dist;
                        p.x += Math.cos(angle) * overlap;
                        p.y += Math.sin(angle) * overlap;
                        p.vx += Math.cos(angle) * 11;
                        p.vy += Math.sin(angle) * 11;
                        p.squashX = 0.68; p.squashY = 1.32;
                        addComicPopup(b.x, b.y, 'PANAS!', '#FFBE0B');
                    }
                });

                // Ambil Item Power-up
                if (giftBox && Math.hypot(p.x - giftBox.x, p.y - giftBox.y) < p.radius + giftBox.radius) {
                    playSound('item');
                    if (giftBox.type === 'BOMB') {
                        p.heldItem = 'BOMB';
                        addConfetti(giftBox.x, giftBox.y, '#3D2314', 18);
                        addComicPopup(giftBox.x, giftBox.y, 'DAPAT BOM!', '#3D2314');
                        if (!p.isBot) {
                            socket.emit('host:player_state', {
                                targetId: p.id,
                                payload: { item: 'BOMB', vibrateMs: 120 }
                            });
                        }
                    } else {
                        p.item = giftBox.type;
                        p.itemTimer = 420;
                        addConfetti(giftBox.x, giftBox.y, '#06D6A0', 18);
                        addComicPopup(giftBox.x, giftBox.y, giftBox.type === 'GIANT' ? 'JUMBO!' : 'NGEBUT!', '#06D6A0');
                    }
                    giftBox = null;
                }
            } else if (p.status === 'FALLING') {
                activeOrFallingCount++;
                p.fallProgress += 0.04;
                p.x += p.vx * 0.4;
                p.y += p.vy * 0.4;
                if (p.fallProgress >= 1) {
                    p.status = 'GHOST';
                    p.item = null;
                    if (!p.isBot) {
                        socket.emit('host:player_state', { targetId: p.id, payload: { status: 'GHOST', item: null, vibrateMs: 300 } });
                    }
                }
            } else if (p.status === 'GHOST') {
                if (!p.isBot && Math.hypot(p.inputX, p.inputY) > 0.15) {
                    const targetAngle = Math.atan2(p.inputY, p.inputX);
                    let diff = targetAngle - p.ghostAngle;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    p.ghostAngle += diff * 0.08;
                } else if (!p.isBot) {
                    p.ghostAngle += 0.015;
                }
                p.x = table.x + Math.cos(p.ghostAngle) * (table.radius + 44);
                p.y = table.y + Math.sin(p.ghostAngle) * (table.radius + 44);
            }
        });

        // Tabrakan antar pemain
        const pArr = Array.from(players.values());
        const comicWords = ['DUAR!', 'MINGGIR!', 'SENGGOL!', 'AWAS!'];
        for (let i = 0; i < pArr.length; i++) {
            for (let j = i + 1; j < pArr.length; j++) {
                const p1 = pArr[i]; const p2 = pArr[j];
                if (p1.status !== 'ACTIVE' || p2.status !== 'ACTIVE') continue;
                const dx = p2.x - p1.x; const dy = p2.y - p1.y;
                const dist = Math.hypot(dx, dy);
                const minDist = p1.radius + p2.radius;
                if (dist < minDist && dist > 0) {
                    playSound('bump');
                    screenShake = 8;
                    p1.collisions++; p2.collisions++;
                    const angle = Math.atan2(dy, dx);
                    const overlap = minDist - dist;
                    p1.x -= Math.cos(angle) * overlap * 0.5;
                    p1.y -= Math.sin(angle) * overlap * 0.5;
                    p2.x += Math.cos(angle) * overlap * 0.5;
                    p2.y += Math.sin(angle) * overlap * 0.5;

                    const knock1 = p2.item === 'GIANT' ? 15 : 9;
                    const knock2 = p1.item === 'GIANT' ? 15 : 9;
                    const tempVx = p1.vx; const tempVy = p1.vy;
                    p1.vx = p2.vx * 0.85 - Math.cos(angle) * knock1;
                    p1.vy = p2.vy * 0.85 - Math.sin(angle) * knock1;
                    p2.vx = tempVx * 0.85 + Math.cos(angle) * knock2;
                    p2.vy = tempVy * 0.85 + Math.sin(angle) * knock2;

                    p1.squashX = 1.38; p1.squashY = 0.62;
                    p2.squashX = 1.38; p2.squashY = 0.62;

                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;
                    addConfetti(midX, midY, '#FFBE0B', 12);
                    const word = comicWords[(p1.collisions + p2.collisions) % comicWords.length];
                    addComicPopup(midX, midY, word, '#FF4D6D');
                }
            }
        }

        // Gelombang angin Hantu Kipas
        for (let i = windWaves.length - 1; i >= 0; i--) {
            const w = windWaves[i];
            w.radius += 9;
            players.forEach(p => {
                if (p.status === 'ACTIVE' && Math.abs(Math.hypot(p.x - w.x, p.y - w.y) - w.radius) < 30) {
                    p.vx += Math.cos(w.angle) * 4.5;
                    p.vy += Math.sin(w.angle) * 4.5;
                }
            });
            if (w.radius > w.maxRadius) windWaves.splice(i, 1);
        }

        if (players.size > 1 && activeOrFallingCount <= 1 && gameState === 'PLAYING') {
            endGame();
        }
    }

    function renderGame() {
        ctx.save();
        if (screenShake > 0) {
            const sx = (Math.random() - 0.5) * screenShake * 2;
            const sy = (Math.random() - 0.5) * screenShake * 2;
            ctx.translate(sx, sy);
        }

        // 1. Latar Taplak Meja Pesta Pastel (#FFF5F7 + Polkadot #FDE2E4)
        ctx.fillStyle = '#FFF5F7';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#FDE2E4';
        const spacing = 56;
        for (let x = 0; x < canvas.width + spacing; x += spacing) {
            for (let y = 0; y < canvas.height + spacing; y += spacing) {
                const offsetX = (Math.floor(y / spacing) % 2) * (spacing / 2);
                ctx.beginPath();
                ctx.arc(x + offsetX, y, 7, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Bayangan & Piring Kue Tart Bawah
        ctx.beginPath();
        ctx.arc(table.x, table.y + 14, table.radius + 32, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(61, 35, 20, 0.14)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(table.x, table.y, table.radius + 28, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#FFBE0B';
        ctx.stroke();

        // 3. Pinggiran Krim Stroberi (Zona Bahaya)
        ctx.beginPath();
        ctx.arc(table.x, table.y, table.radius + 10, 0, Math.PI * 2);
        ctx.fillStyle = '#FF4D6D';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#C9184A';
        ctx.stroke();

        // 4. Permukaan Kue Vanila (#FFF9EC)
        ctx.beginPath();
        ctx.arc(table.x, table.y, table.radius - 16, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF9EC';
        ctx.fill();

        // Renda Krim Kocok Putih di sekeliling tepi kue
        const scallops = 36;
        for (let i = 0; i < scallops; i++) {
            const a = (i / scallops) * Math.PI * 2;
            const sx = table.x + Math.cos(a) * (table.radius - 14);
            const sy = table.y + Math.sin(a) * (table.radius - 14);
            ctx.beginPath();
            ctx.arc(sx, sy, 13, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FFE5EC';
            ctx.stroke();
        }

        // Taburan Meses Warna-warni di atas kue
        sprinkles.forEach(s => {
            const sx = table.x + s.rx * (table.radius - 30);
            const sy = table.y + s.ry * (table.radius - 30);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(s.angle);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.roundRect(-6, -2.5, 12, 5, 2.5);
            ctx.fill();
            ctx.restore();
        });

        // 5. Bumper Tengah: Lilin Ulang Tahun Belang + Api Bergoyang
        bumpers.forEach((b, idx) => {
            // Bayangan lilin
            ctx.beginPath();
            ctx.arc(b.x, b.y + 6, b.radius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(61, 35, 20, 0.18)';
            ctx.fill();

            // Badan lilin
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.lineWidth = 5;
            ctx.strokeStyle = b.color;
            ctx.stroke();

            // Lingkaran dalam lilin
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius - 9, 0, Math.PI * 2);
            ctx.fillStyle = b.color;
            ctx.fill();

            // Api lilin bergoyang
            const flicker = Math.sin(Date.now() / 90 + idx) * 3;
            ctx.save();
            ctx.translate(b.x + flicker * 0.5, b.y - 4);
            ctx.beginPath();
            ctx.ellipse(0, 0, 7, 12, flicker * 0.05, 0, Math.PI * 2);
            ctx.fillStyle = '#FFBE0B';
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(0, 2, 4, 7, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.restore();
        });

        // 6. Item Power-up: Permen Lollipop (GIANT), Ceri Kilau (SPEED), atau Bom (BOMB)
        if (giftBox) {
            const bob = Math.sin(Date.now() / 200) * 5;
            ctx.save();
            ctx.translate(giftBox.x, giftBox.y + bob);

            // Aura cahaya item
            ctx.beginPath();
            ctx.arc(0, 0, 28, 0, Math.PI * 2);
            ctx.fillStyle = giftBox.type === 'GIANT' ? 'rgba(255, 77, 109, 0.22)' : 'rgba(58, 134, 255, 0.22)';
            ctx.fill();

            if (giftBox.type === 'GIANT') {
                // Batang Lollipop
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(-3, 6, 6, 18);
                // Kepala Lollipop Pelangi
                ctx.beginPath();
                ctx.arc(0, -2, 16, 0, Math.PI * 2);
                ctx.fillStyle = '#FF4D6D';
                ctx.fill();
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#FFFFFF';
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, -2, 9, 0, Math.PI * 1.5);
                ctx.strokeStyle = '#FFBE0B';
                ctx.stroke();
            } else if (giftBox.type === 'BOMB') {
                // Badan bom bundar
                ctx.beginPath();
                ctx.arc(0, 3, 14, 0, Math.PI * 2);
                ctx.fillStyle = '#2B2D42';
                ctx.fill();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = '#FFFFFF';
                ctx.stroke();
                // Sumbu & percikan api
                ctx.beginPath();
                ctx.moveTo(4, -10);
                ctx.quadraticCurveTo(10, -17, 14, -14);
                ctx.strokeStyle = '#D97706';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(14, -14, 4, 0, Math.PI * 2);
                ctx.fillStyle = '#FFBE0B';
                ctx.fill();
            } else {
                // Ceri Kilau (Speed)
                ctx.strokeStyle = '#06D6A0';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-7, 4); ctx.quadraticCurveTo(0, -14, 2, -16);
                ctx.moveTo(8, 6); ctx.quadraticCurveTo(4, -10, 2, -16);
                ctx.stroke();

                ctx.fillStyle = '#FF0055';
                ctx.beginPath(); ctx.arc(-8, 6, 9, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(8, 8, 9, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath(); ctx.arc(-10, 3, 2.5, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(6, 5, 2.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // 7. Gelombang Angin Hantu Kipas
        windWaves.forEach(w => {
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.radius, w.angle - 0.55, w.angle + 0.55);
            ctx.lineWidth = 7;
            ctx.strokeStyle = 'rgba(58, 134, 255, 0.65)';
            ctx.stroke();
        });

        // 8. Partikel Konfeti
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= p.decay;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            ctx.restore();
            if (p.life <= 0) particles.splice(i, 1);
        }

        // 9. Karakter Pemain
        players.forEach(p => {
            if (p.status === 'ACTIVE' || p.status === 'FALLING') {
                const scaleFactor = p.status === 'FALLING' ? Math.max(0.05, 1 - p.fallProgress) : 1;
                const spinAngle = p.status === 'FALLING' ? p.fallProgress * Math.PI * 4 : 0;

                // Bayangan 2.5D di bawah karakter
                if (p.status === 'ACTIVE') {
                    ctx.beginPath();
                    ctx.ellipse(p.x, p.y + p.radius * 0.75, p.radius * 0.9, p.radius * 0.45, 0, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(61, 35, 20, 0.2)';
                    ctx.fill();
                }

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(spinAngle);
                ctx.scale(p.squashX * scaleFactor, p.squashY * scaleFactor);

                // Aura Power-up
                if (p.item) {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
                    ctx.fillStyle = p.item === 'GIANT' ? 'rgba(255, 77, 109, 0.35)' : 'rgba(58, 134, 255, 0.35)';
                    ctx.fill();
                }

                // Indikator arah hadap (segitiga kecil di tepi karakter)
                ctx.save();
                ctx.rotate(p.lastAngle);
                ctx.beginPath();
                ctx.moveTo(p.radius + 9, 0);
                ctx.lineTo(p.radius - 1, -7);
                ctx.lineTo(p.radius - 1, 7);
                ctx.closePath();
                ctx.fillStyle = '#FFBE0B';
                ctx.fill();
                ctx.restore();

                // Badan karakter
                ctx.beginPath();
                ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = p.avatar?.color || '#FF4D6D';
                ctx.fill();
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#FFFFFF';
                ctx.stroke();

                // Emoji Avatar
                ctx.font = `${Math.round(p.radius * 1.15)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(p.avatar?.emoji || '🍩', 0, 2);
                ctx.restore();

                // Pill Nama Pemain
                if (p.status === 'ACTIVE') {
                    ctx.save();
                    ctx.font = '700 13px Fredoka, sans-serif';
                    const textWidth = ctx.measureText(p.name).width;
                    const pillW = textWidth + 18;
                    const pillH = 22;
                    const pillY = p.y - p.radius - 26;

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                    ctx.beginPath();
                    ctx.roundRect(p.x - pillW / 2, pillY, pillW, pillH, 11);
                    ctx.fill();
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = p.avatar?.color || '#FF4D6D';
                    ctx.stroke();

                    ctx.fillStyle = '#3D2314';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(p.name, p.x, pillY + pillH / 2 + 1);
                    ctx.restore();
                }

                // Render Bom yang menempel + hitung mundur detik
                if (p.status === 'ACTIVE' && p.attachedBomb) {
                    const secLeft = (p.attachedBomb.timer / 60).toFixed(1);
                    const isUrgent = p.attachedBomb.timer < 45;
                    const blink = isUrgent && Math.floor(p.attachedBomb.timer / 4) % 2 === 0;
                    const bx = p.x + p.radius * 0.7;
                    const by = p.y - p.radius * 0.4;

                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(bx, by, 13, 0, Math.PI * 2);
                    ctx.fillStyle = blink ? '#FF4D6D' : '#2B2D42';
                    ctx.fill();
                    ctx.lineWidth = 2.5;
                    ctx.strokeStyle = '#FFBE0B';
                    ctx.stroke();

                    ctx.font = '700 11px Fredoka, sans-serif';
                    ctx.fillStyle = '#FFFFFF';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(secLeft, bx, by + 1);
                    ctx.restore();
                }
            } else if (p.status === 'GHOST') {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.beginPath();
                ctx.arc(0, 0, 24, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.fill();
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#3A86FF';
                ctx.stroke();

                ctx.font = '22px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('👻', 0, 1);
                ctx.restore();

                ctx.save();
                ctx.font = '700 11px Fredoka, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#3A86FF';
                ctx.fillText(`${p.name}`, p.x, p.y - 30);
                ctx.restore();
            }
        });

        // 10. Teks Komik Melayang
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
            const ft = floatingTexts[i];
            ft.y += ft.vy;
            ft.life -= 0.025;
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.life);
            ctx.font = '700 22px Fredoka, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#FFFFFF';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
            if (ft.life <= 0) floatingTexts.splice(i, 1);
        }

        ctx.restore();
    }

    function endGame() {
        if (gameState !== 'PLAYING') return;
        gameState = 'PODIUM';
        stopBgm();
        playVictoryFanfare();
        if (timerInterval) clearInterval(timerInterval);
        if (giftTimer) clearInterval(giftTimer);
        gameHud.style.display = 'none';

        let bestPlayer = null;
        let maxCollisions = -1;
        let activeRemaining = [];

        players.forEach(p => {
            if (p.status === 'ACTIVE') activeRemaining.push(p);
            if (p.collisions > maxCollisions) {
                maxCollisions = p.collisions;
                bestPlayer = p;
            }
        });

        let winner = activeRemaining.length === 1 ? activeRemaining[0] : bestPlayer;
        if (!winner && players.size > 0) winner = Array.from(players.values())[0];

        if (winner) {
            winnerAvatar.textContent = winner.avatar?.emoji || '👑';
            winnerAvatar.style.background = winner.avatar?.color || '#FFBE0B';
            winnerName.textContent = winner.name;
            winnerTitleBadge.textContent = `👑 Raja Senggol (${winner.collisions} Tabrakan)`;
        } else {
            winnerAvatar.textContent = '🎂';
            winnerName.textContent = 'Seri!';
            winnerTitleBadge.textContent = 'Tidak ada pemenang';
        }

        podiumScreen.style.opacity = '1';
        podiumScreen.style.pointerEvents = 'auto';

        setTimeout(() => {
            if (gameState === 'PODIUM') {
                startGame();
            }
        }, 6000);
    }
});