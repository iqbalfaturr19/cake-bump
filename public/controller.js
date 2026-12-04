/**
 * public/controller.js
 * Mobile web controller for "Senggol Pesta!" party game.
 */

document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    const joinView = document.getElementById('join-view');
    const controllerView = document.getElementById('controller-view');
    const joinForm = document.getElementById('join-form');
    const inputRoomCode = document.getElementById('input-room-code');
    const inputPlayerName = document.getElementById('input-player-name');
    const joinError = document.getElementById('join-error');
    
    const headerRoomCode = document.getElementById('header-room-code');
    const playerDisplayName = document.getElementById('player-display-name');
    const playerAvatarBadge = document.getElementById('player-avatar-badge');
    const playerStatusBadge = document.getElementById('player-status-badge');
    const vipControls = document.getElementById('vip-controls');
    const btnStartGame = document.getElementById('btn-start-game');

    const joystickZone = document.getElementById('joystick-zone');
    const joystickBase = document.getElementById('joystick-base');
    const joystickStick = document.getElementById('joystick-stick');
    
    const btnDash = document.getElementById('btn-dash');
    const dashBtnIcon = document.getElementById('dash-btn-icon');
    const dashBtnText = document.getElementById('dash-btn-text');
    
    const btnItem = document.getElementById('btn-item');
    const itemNameLabel = document.getElementById('item-name-label');

    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');

    const AVATAR_OPTIONS = [
        { name: 'Donat', emoji: '🍩', color: '#D97706' },
        { name: 'Cupcake', emoji: '🧁', color: '#EC4899' },
        { name: 'Puding', emoji: '🍮', color: '#F59E0B' },
        { name: 'Kue Cubit', emoji: '🥞', color: '#10B981' },
        { name: 'Bolu', emoji: '🍰', color: '#06B6D4' },
        { name: 'Biskuit', emoji: '🍪', color: '#8B5CF6' },
        { name: 'Stroberi', emoji: '🍓', color: '#FF4D6D' },
        { name: 'Es Krim', emoji: '🍨', color: '#3A86FF' }
    ];

    let selectedAvatarIndex = Math.floor(Math.random() * AVATAR_OPTIONS.length);
    const selectAvatarEl = document.getElementById('select-avatar');
    const avatarPreviewDot = document.getElementById('avatar-preview-dot');
    const avatarBadgeEl = document.getElementById('player-avatar-badge');

    function updateAvatarPreview() {
        const av = AVATAR_OPTIONS[selectedAvatarIndex];
        if (!av) return;
        if (avatarPreviewDot) {
            avatarPreviewDot.textContent = av.emoji;
            avatarPreviewDot.style.backgroundColor = av.color;
        }
    }

    if (selectAvatarEl) {
        selectAvatarEl.innerHTML = '';
        AVATAR_OPTIONS.forEach((av, idx) => {
            const opt = document.createElement('option');
            opt.value = idx;
            opt.textContent = `${av.emoji}  ${av.name}`;
            selectAvatarEl.appendChild(opt);
        });
        selectAvatarEl.value = String(selectedAvatarIndex);
        updateAvatarPreview();

        selectAvatarEl.addEventListener('change', (e) => {
            selectedAvatarIndex = parseInt(e.target.value, 10) || 0;
            updateAvatarPreview();
        });
    }

    function applyAvatarToHeader(avatar) {
        if (!avatarBadgeEl || !avatar) return;
        avatarBadgeEl.textContent = avatar.emoji;
        avatarBadgeEl.style.backgroundColor = avatar.color;
        avatarBadgeEl.style.borderColor = '#FFFFFF';
    }

    // Bonus: tap ikon avatar di header HP saat menunggu di lobi untuk ganti cepat
    if (avatarBadgeEl) {
        avatarBadgeEl.addEventListener('click', () => {
            selectedAvatarIndex = (selectedAvatarIndex + 1) % AVATAR_OPTIONS.length;
            const nextAvatar = AVATAR_OPTIONS[selectedAvatarIndex];
            applyAvatarToHeader(nextAvatar);
            socket.emit('player:update_avatar', { avatar: nextAvatar });
        });
    }

    let currentRoomCode = '';
    let currentPlayer = null;
    let activeItemName = null;

    let moveX = 0;
    let moveY = 0;
    let dashTriggered = false;
    let itemTriggered = false;
    let inputActive = false;

    let joystickTouchId = null;
    let joystickCenter = { x: 0, y: 0 };
    const maxJoystickRadius = 50;

    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    if (roomParam) {
        inputRoomCode.value = roomParam.trim().toUpperCase();
        inputPlayerName.focus();
    }

    joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = inputRoomCode.value.trim().toUpperCase();
        const name = inputPlayerName.value.trim();

        if (code.length !== 4) {
            showJoinError('Kode Room harus 4 huruf.');
            return;
        }
        if (!name) {
            showJoinError('Nama pemain wajib diisi.');
            return;
        }

        joinError.classList.add('hidden');
        socket.emit('player:join', {
            code,
            name,
            avatar: AVATAR_OPTIONS[selectedAvatarIndex]
        });
    });

    function showJoinError(msg) {
        joinError.textContent = msg;
        joinError.classList.remove('hidden');
    }

    socket.on('join:success', (data) => {
        currentRoomCode = data.roomCode;
        currentPlayer = data.player;

        joinView.classList.add('hidden');
        controllerView.classList.remove('hidden');

        headerRoomCode.textContent = currentRoomCode;
        playerDisplayName.textContent = currentPlayer.name;
        playerAvatarBadge.textContent = currentPlayer.avatar?.emoji || '🎮';
        
        if (currentPlayer.avatar?.color) {
            playerAvatarBadge.style.backgroundColor = currentPlayer.avatar.color;
        }

        if (currentPlayer.isVip) {
            vipControls.classList.remove('hidden');
        }

        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    });

    socket.on('join:error', (message) => {
        showJoinError(message || 'Gagal bergabung ke room.');
    });

    socket.on('controller:promoted_vip', () => {
        if (currentPlayer) currentPlayer.isVip = true;
        vipControls.classList.remove('hidden');
    });

    let lastStartTap = 0;
    const triggerStartGame = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const now = Date.now();
        if (now - lastStartTap < 500) return; // Cegah double-trigger
        lastStartTap = now;

        socket.emit('player:command', { command: 'START_GAME' });

        // Feedback visual langsung di tombol HP
        const originalText = btnStartGame.textContent;
        btnStartGame.textContent = '🚀 MEMULAI...';
        btnStartGame.classList.add('scale-95', 'opacity-80');
        setTimeout(() => {
            btnStartGame.textContent = originalText;
            btnStartGame.classList.remove('scale-95', 'opacity-80');
        }, 600);
    };

    btnStartGame.addEventListener('touchstart', triggerStartGame, { passive: false });
    btnStartGame.addEventListener('click', triggerStartGame);

    socket.on('controller:state_update', (state) => {
        if (state) {
            if (state.vibrateMs && state.vibrateMs > 0 && navigator.vibrate) {
                try { navigator.vibrate(state.vibrateMs); } catch (e) {}
            }

            if (state.status === 'GHOST') {
                playerStatusBadge.textContent = '👻 HANTU KIPAS';
                playerStatusBadge.className = 'text-[10px] font-bold text-cyan-400 tracking-wider animate-pulse';
                dashBtnIcon.textContent = '💨';
                dashBtnText.textContent = 'TIUP ANGIN!';
            } else if (state.status === 'ACTIVE' || !state.status) {
                playerStatusBadge.textContent = 'SIAP';
                playerStatusBadge.className = 'text-[10px] font-bold text-slate-400 tracking-wider';
                dashBtnIcon.textContent = '🔥';
                dashBtnText.textContent = 'SENGGOOOL!';
            }

            if (state.item) {
                activeItemName = state.item;
                itemNameLabel.textContent = activeItemName;
                btnItem.classList.remove('opacity-40', 'pointer-events-none');
                btnItem.classList.add('bg-amber-500', 'text-slate-950', 'shadow-amber-500/50', 'animate-bounce');
            } else {
                activeItemName = null;
                itemNameLabel.textContent = 'KOSONG';
                btnItem.classList.add('opacity-40', 'pointer-events-none');
                btnItem.classList.remove('bg-amber-500', 'text-slate-950', 'shadow-amber-500/50', 'animate-bounce');
            }
        }
    });

    socket.on('room:closed', (data) => {
        modalTitle.textContent = 'Room Ditutup';
        modalMessage.textContent = data?.message || 'Room telah ditutup oleh Host.';
        modalOverlay.classList.remove('hidden');
    });

    socket.on('disconnect', () => {
        modalTitle.textContent = 'Koneksi Terputus';
        modalMessage.textContent = 'Terputus dari server game.';
        modalOverlay.classList.remove('hidden');
    });

    joystickZone.addEventListener('pointerdown', (e) => {
        const rect = joystickZone.getBoundingClientRect();
        const touchX = e.clientX;
        const touchY = e.clientY;

        joystickTouchId = e.pointerId;
        joystickCenter = { x: touchX, y: touchY };

        joystickBase.style.display = 'flex';
        joystickBase.style.left = `${touchX - rect.left - joystickBase.offsetWidth / 2}px`;
        joystickBase.style.top = `${touchY - rect.top - joystickBase.offsetHeight / 2}px`;
        joystickStick.style.transform = `translate(0px, 0px)`;

        inputActive = true;
        joystickZone.setPointerCapture(e.pointerId);
    });

    joystickZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== joystickTouchId) return;

        const dx = e.clientX - joystickCenter.x;
        const dy = e.clientY - joystickCenter.y;
        const distance = Math.hypot(dx, dy);

        let angle = Math.atan2(dy, dx);
        let clampedDist = Math.min(distance, maxJoystickRadius);

        let stickX = Math.cos(angle) * clampedDist;
        let stickY = Math.sin(angle) * clampedDist;

        joystickStick.style.transform = `translate(${stickX}px, ${stickY}px)`;

        moveX = parseFloat((stickX / maxJoystickRadius).toFixed(3));
        moveY = parseFloat((stickY / maxJoystickRadius).toFixed(3));
        inputActive = true;
    });

    function releaseJoystick(e) {
        if (e && e.pointerId !== undefined && e.pointerId !== joystickTouchId) return;
        joystickTouchId = null;
        joystickBase.style.display = 'none';
        joystickStick.style.transform = `translate(0px, 0px)`;
        moveX = false ? 0 : 0; // simple fix
        moveX = 0;
        moveY = 0;
    }

    joystickZone.addEventListener('pointerup', releaseJoystick);
    joystickZone.addEventListener('pointercancel', releaseJoystick);

    btnDash.classList.add('transition-all', 'duration-75');
    btnItem.classList.add('transition-all', 'duration-75');

    function bindTactileButton(btn, isDash, onPress) {
        const press = (e) => {
            if (e.type === 'touchstart') e.preventDefault();
            btn.classList.add('translate-y-2', 'scale-95', 'brightness-110');
            if (isDash) {
                btn.classList.remove('border-b-6', 'shadow-2xl');
                btn.classList.add('border-b-2', 'shadow-md');
            }
            onPress();
        };

        const release = () => {
            btn.classList.remove('translate-y-2', 'scale-95', 'brightness-110');
            if (isDash) {
                btn.classList.remove('border-b-2', 'shadow-md');
                btn.classList.add('border-b-6', 'shadow-2xl');
            }
        };

        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release);
        btn.addEventListener('touchcancel', release);
        btn.addEventListener('mousedown', press);
        btn.addEventListener('mouseup', release);
        btn.addEventListener('mouseleave', release);
    }

    bindTactileButton(btnDash, true, () => {
        dashTriggered = true;
        inputActive = true;
    });

    bindTactileButton(btnItem, false, () => {
        if (activeItemName) {
            itemTriggered = true;
            inputActive = true;
        }
    });

    setInterval(() => {
        if (!currentRoomCode || !currentPlayer) return;

        if (inputActive || moveX !== 0 || moveY !== 0 || dashTriggered || itemTriggered) {
            socket.emit('player:input', {
                moveX: moveX,
                moveY: moveY,
                dash: dashTriggered,
                item: itemTriggered
            });

            dashTriggered = false;
            itemTriggered = false;

            if (moveX === 0 && moveY === 0) {
                inputActive = false;
            }
        }
    }, 40);
});
