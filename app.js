// ==================== پینتو - نسخه ۱.۱ ====================

const SUPABASE_URL = 'https://pbwvjcfdxuirdgzqhscb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9fastc6I3YWMAD2VTL0oig_mpGT9kH6';

let supabaseClient = null;
try {
  if (window.supabase && window.supabase.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) {}

// ==================== بازیکن ====================
const AVATARS = ['🎨', '🦊', '🐱', '🐸', '🐼', '🦁', '🐨', '🐰', '🐯', '🐮', '🐷', '🐸', '🐵', '🦄', '🐲', '🤖'];

const player = {
  id: localStorage.getItem('pinto_id') || ('p_' + Math.random().toString(36).substr(2, 9)),
  name: localStorage.getItem('pinto_name') || '',
  avatar: localStorage.getItem('pinto_avatar') || '🎨',
  coins: parseInt(localStorage.getItem('pinto_coins') || '50'),
  xp: parseInt(localStorage.getItem('pinto_xp') || '0'),
  games: parseInt(localStorage.getItem('pinto_games') || '0'),
  wins: parseInt(localStorage.getItem('pinto_wins') || '0'),
  ownedColors: JSON.parse(localStorage.getItem('pinto_colors') || '["#000000","#e74c3c","#3498db"]')
};

function savePlayer() {
  localStorage.setItem('pinto_id', player.id);
  localStorage.setItem('pinto_name', player.name);
  localStorage.setItem('pinto_avatar', player.avatar);
  localStorage.setItem('pinto_coins', player.coins);
  localStorage.setItem('pinto_xp', player.xp);
  localStorage.setItem('pinto_games', player.games);
  localStorage.setItem('pinto_wins', player.wins);
  localStorage.setItem('pinto_colors', JSON.stringify(player.ownedColors));
  updateUIStats();
}

function updateUIStats() {
  const el = (id) => document.getElementById(id);
  if (el('stat-coins')) el('stat-coins').textContent = player.coins;
  if (el('stat-games')) el('stat-games').textContent = player.games;
  if (el('stat-wins')) el('stat-wins').textContent = player.wins;
  if (el('main-name')) el('main-name').textContent = player.name || 'بازیکن';
  if (el('main-avatar')) el('main-avatar').textContent = player.avatar;
  if (el('shop-coins')) el('shop-coins').textContent = player.coins;
  if (el('game-coins')) el('game-coins').textContent = player.coins;
  if (el('settings-name')) el('settings-name').textContent = player.name;
}

// لیست اسم‌های گرفته‌شده (شبیه‌سازی uniqueness)
function getTakenNames() {
  return JSON.parse(localStorage.getItem('pinto_taken_names') || '[]');
}

function addTakenName(name) {
  const list = getTakenNames();
  if (!list.includes(name)) {
    list.push(name);
    localStorage.setItem('pinto_taken_names', JSON.stringify(list));
  }
}

// ==================== صفحات ====================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(id);
  if (screen) screen.classList.add('active');
}

function showModal(title, message, callback) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-message').textContent = message;
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal-ok').onclick = () => {
    document.getElementById('modal').classList.add('hidden');
    if (callback) callback();
  };
}

// ==================== Canvas ====================
let canvas, ctx, viewCanvas, viewCtx;
let isDrawing = false;
let currentColor = '#000000';
let isEraser = false;

function initCanvas() {
  canvas = document.getElementById('draw-canvas');
  ctx = canvas.getContext('2d');
  viewCanvas = document.getElementById('view-canvas');
  viewCtx = viewCanvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  canvas.addEventListener('mousedown', startDraw);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDraw);
  canvas.addEventListener('mouseleave', stopDraw);
  canvas.addEventListener('touchstart', handleTouch, { passive: false });
  canvas.addEventListener('touchmove', handleTouch, { passive: false });
  canvas.addEventListener('touchend', stopDraw);
}

function resizeCanvas() {
  if (!canvas || !viewCanvas) return;
  [canvas, viewCanvas].forEach((c, i) => {
    const container = c.parentElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = rect.width * dpr;
    c.height = rect.height * dpr;
    c.style.width = rect.width + 'px';
    c.style.height = rect.height + 'px';
    const context = i === 0 ? ctx : viewCtx;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.scale(dpr, dpr);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    if (i === 0) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, rect.width, rect.height);
    }
  });
}

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const src = e.touches ? e.touches[0] : e;
  return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

function startDraw(e) {
  isDrawing = true;
  const pos = getPos(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
}

function draw(e) {
  if (!isDrawing) return;
  e.preventDefault();
  const pos = getPos(e);
  ctx.strokeStyle = isEraser ? '#ffffff' : currentColor;
  ctx.lineWidth = isEraser ? 18 : 4;
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
}

function stopDraw() {
  isDrawing = false;
  ctx.beginPath();
}

function handleTouch(e) {
  e.preventDefault();
  if (e.type === 'touchstart') startDraw(e);
  else if (e.type === 'touchmove') draw(e);
}

function clearCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, rect.width, rect.height);
}

// ==================== لابی و آنلاین ====================
let currentRoom = null;
let countdownInterval = null;

function renderLobbyPlayers() {
  const grid = document.getElementById('players-grid');
  grid.innerHTML = '';

  const maxSlots = 10;
  for (let i = 0; i < maxSlots; i++) {
    const p = currentRoom.players[i];
    const div = document.createElement('div');
    div.className = 'player-slot' + (p ? ' filled' : '');
    div.innerHTML = `
      <div class="slot-avatar">${p ? p.avatar : '?'}</div>
      <div class="slot-name">${p ? p.name : 'خالی'}</div>
    `;
    grid.appendChild(div);
  }

  document.getElementById('player-count').textContent = `${currentRoom.players.length} / ۱۰`;

  // اگر به ۴ نفر رسیدیم، شمارش معکوس شروع شود
  if (currentRoom.players.length >= 4 && !countdownInterval && currentRoom.status === 'lobby') {
    startCountdown();
  }
}

function startCountdown() {
  let sec = 10;
  document.getElementById('countdown-box').classList.remove('hidden');
  document.getElementById('countdown-num').textContent = sec;
  document.getElementById('lobby-hint').textContent = 'بازیکن‌ها کامل شدند!';

  countdownInterval = setInterval(() => {
    sec--;
    document.getElementById('countdown-num').textContent = sec;
    if (sec <= 0) {
      clearInterval(countdownInterval);
      countdownInterval = null;
      // فعلاً فقط پیام می‌دهیم (گیم‌پلی کامل آنلاین بعداً)
      showModal('بازی شروع شد!', 'نسخه کامل گیم‌پلی آنلاین به زودی اضافه می‌شود.\nفعلاً می‌توانید از اتاق خارج شوید.', () => {
        currentRoom = null;
        showScreen('main-menu');
      });
    }
  }, 1000);
}

function createRoom() {
  const code = Math.random().toString(36).substr(2, 6).toUpperCase();
  currentRoom = {
    code,
    host: player.id,
    players: [{ id: player.id, name: player.name, avatar: player.avatar, isHost: true }],
    status: 'lobby',
    isRandom: false
  };
  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');
  showModal('اتاق ساخته شد', `کد اتاق: ${code}\nاین کد را برای دوستانت بفرست.`);
}

function joinRoom() {
  const code = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (!code || code.length < 4) {
    showModal('خطا', 'لطفاً یک کد معتبر وارد کنید.');
    return;
  }
  currentRoom = {
    code,
    host: 'other',
    players: [
      { id: 'host', name: 'میزبان', avatar: '🦊', isHost: true },
      { id: player.id, name: player.name, avatar: player.avatar, isHost: false }
    ],
    status: 'lobby',
    isRandom: false
  };
  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');
}

function startRandomMatch() {
  currentRoom = {
    code: 'RND' + Math.floor(Math.random() * 900 + 100),
    host: player.id,
    players: [{ id: player.id, name: player.name, avatar: player.avatar, isHost: true }],
    status: 'lobby',
    isRandom: true
  };

  document.getElementById('lobby-code').textContent = currentRoom.code;
  document.getElementById('lobby-title').textContent = 'در حال پیدا کردن بازیکن...';
  document.getElementById('lobby-code-box').classList.add('hidden');
  document.getElementById('countdown-box').classList.add('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');

  // شبیه‌سازی ورود بازیکن‌های دیگر
  const fakePlayers = [
    { name: 'سارا', avatar: '🐱' },
    { name: 'علی', avatar: '🦊' },
    { name: 'مینا', avatar: '🐼' },
    { name: 'رضا', avatar: '🦁' },
    { name: 'نگار', avatar: '🐰' },
    { name: 'امیر', avatar: '🐯' },
    { name: 'هستی', avatar: '🐨' }
  ].sort(() => Math.random() - 0.5);

  let idx = 0;
  const maxAdd = 3 + Math.floor(Math.random() * 2); // ۳ یا ۴ نفر

  const interval = setInterval(() => {
    if (!currentRoom || currentRoom.players.length >= 4 + maxAdd || idx >= maxAdd) {
      clearInterval(interval);
      return;
    }
    currentRoom.players.push({
      id: 'bot_' + idx,
      name: fakePlayers[idx].name,
      avatar: fakePlayers[idx].avatar,
      isHost: false
    });
    idx++;
    renderLobbyPlayers();
  }, 900 + Math.random() * 800);
}

// ==================== فروشگاه ====================
const SHOP_COLORS = [
  { id: '#000000', name: 'مشکی', price: 0 },
  { id: '#e74c3c', name: 'قرمز', price: 0 },
  { id: '#3498db', name: 'آبی', price: 0 },
  { id: '#2ecc71', name: 'سبز', price: 30 },
  { id: '#f1c40f', name: 'زرد', price: 30 },
  { id: '#9b59b6', name: 'بنفش', price: 50 },
  { id: '#e67e22', name: 'نارنجی', price: 40 },
  { id: '#1abc9c', name: 'فیروزه‌ای', price: 50 },
  { id: '#e91e63', name: 'صورتی', price: 60 },
  { id: '#795548', name: 'قهوه‌ای', price: 40 }
];

function renderShop() {
  const list = document.getElementById('shop-list');
  list.innerHTML = '';
  SHOP_COLORS.forEach(item => {
    const owned = player.ownedColors.includes(item.id);
    const div = document.createElement('div');
    div.className = 'shop-item' + (owned ? ' owned' : '');
    div.innerHTML = `
      <div class="color-preview" style="background:${item.id}"></div>
      <div class="item-info">
        <div class="item-name">${item.name}</div>
        <div class="item-price">${item.price === 0 ? 'رایگان' : item.price + ' سکه'}</div>
      </div>
      <button class="buy-btn" ${owned ? 'disabled' : ''}>${owned ? 'خریداری شده' : 'خرید'}</button>
    `;
    if (!owned) {
      div.querySelector('.buy-btn').onclick = () => buyColor(item);
    }
    list.appendChild(div);
  });
  document.getElementById('shop-coins').textContent = player.coins;
}

function buyColor(item) {
  if (player.coins < item.price) {
    showModal('سکه کافی نیست', `برای خرید این رنگ به ${item.price} سکه نیاز داری.`);
    return;
  }
  player.coins -= item.price;
  player.ownedColors.push(item.id);
  savePlayer();
  renderShop();
  showModal('خرید موفق', `رنگ ${item.name} اضافه شد!`);
}

// ==================== تنظیمات ====================
function renderSettings() {
  const picker = document.getElementById('avatar-picker');
  picker.innerHTML = '';
  AVATARS.forEach(av => {
    const div = document.createElement('div');
    div.className = 'avatar-option' + (av === player.avatar ? ' selected' : '');
    div.textContent = av;
    div.onclick = () => {
      player.avatar = av;
      savePlayer();
      renderSettings();
    };
    picker.appendChild(div);
  });
  document.getElementById('settings-name').textContent = player.name;
}

// ==================== راه‌اندازی ====================
function initApp() {
  setTimeout(() => {
    document.getElementById('loading-screen').classList.remove('active');

    if (!player.name) {
      showScreen('login-screen');
    } else {
      showScreen('main-menu');
      updateUIStats();
    }
    initCanvas();
  }, 1100);

  // ورود اسم
  document.getElementById('btn-set-name').addEventListener('click', () => {
    const name = document.getElementById('username-input').value.trim();
    const errorEl = document.getElementById('username-error');

    if (!name || name.length < 2) {
      errorEl.textContent = 'اسم باید حداقل ۲ حرف باشد';
      errorEl.classList.remove('hidden');
      return;
    }

    const taken = getTakenNames();
    if (taken.includes(name) && name !== player.name) {
      errorEl.textContent = 'این اسم قبلاً گرفته شده';
      errorEl.classList.remove('hidden');
      return;
    }

    player.name = name;
    addTakenName(name);
    savePlayer();
    errorEl.classList.add('hidden');
    showScreen('main-menu');
    updateUIStats();
  });

  // منوی اصلی
  document.getElementById('btn-random-match').addEventListener('click', startRandomMatch);
  document.getElementById('btn-private-room').addEventListener('click', () => showScreen('private-menu'));
  document.getElementById('btn-shop').addEventListener('click', () => {
    renderShop();
    showScreen('shop-screen');
  });
  document.getElementById('btn-settings').addEventListener('click', () => {
    renderSettings();
    showScreen('settings-screen');
  });

  // برگشت‌ها
  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.id === 'leave-room-btn') {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        currentRoom = null;
        showScreen('main-menu');
        return;
      }
      const target = btn.dataset.back || 'main-menu';
      showScreen(target);
    });
  });

  // خصوصی
  document.getElementById('btn-create-room').addEventListener('click', createRoom);
  document.getElementById('btn-join-room').addEventListener('click', joinRoom);

  // ادامه بعد از نتیجه
  document.getElementById('btn-next-round').addEventListener('click', () => {
    showScreen('main-menu');
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
