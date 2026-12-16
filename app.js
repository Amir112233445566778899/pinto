// ==================== پینتو - نسخه قابل بازی ====================

const SUPABASE_URL = 'https://pbwvjcfdxuirdgzqhscb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9fastc6I3YWMAD2VTL0oig_mpGT9kH6';

let supabaseClient = null;
try {
  if (window.supabase && window.supabase.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) {}

// ==================== بازیکن ====================
const AVATARS = ['🎨','🦊','🐱','🐸','🐼','🦁','🐨','🐰','🐯','🐮','🐷','🐵','🦄','🐲','🤖','🌟'];

const player = {
  id: localStorage.getItem('pinto_id') || ('p_' + Math.random().toString(36).substr(2, 9)),
  name: localStorage.getItem('pinto_name') || '',
  avatar: localStorage.getItem('pinto_avatar') || '🎨',
  coins: parseInt(localStorage.getItem('pinto_coins') || '80'),
  games: parseInt(localStorage.getItem('pinto_games') || '0'),
  wins: parseInt(localStorage.getItem('pinto_wins') || '0'),
  ownedColors: JSON.parse(localStorage.getItem('pinto_colors') || '["#000000","#e74c3c","#3498db","#2ecc71"]')
};

function savePlayer() {
  localStorage.setItem('pinto_id', player.id);
  localStorage.setItem('pinto_name', player.name);
  localStorage.setItem('pinto_avatar', player.avatar);
  localStorage.setItem('pinto_coins', player.coins);
  localStorage.setItem('pinto_games', player.games);
  localStorage.setItem('pinto_wins', player.wins);
  localStorage.setItem('pinto_colors', JSON.stringify(player.ownedColors));
  updateUIStats();
}

function updateUIStats() {
  const el = id => document.getElementById(id);
  if (el('stat-coins')) el('stat-coins').textContent = player.coins;
  if (el('stat-games')) el('stat-games').textContent = player.games;
  if (el('stat-wins')) el('stat-wins').textContent = player.wins;
  if (el('main-name')) el('main-name').textContent = player.name || 'بازیکن';
  if (el('main-avatar')) el('main-avatar').textContent = player.avatar;
  if (el('shop-coins')) el('shop-coins').textContent = player.coins;
  if (el('game-coins')) el('game-coins').textContent = player.coins;
  if (el('settings-name')) el('settings-name').textContent = player.name;
}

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
  const s = document.getElementById(id);
  if (s) s.classList.add('active');
}

function showModal(title, message, cb) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-message').textContent = message;
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal-ok').onclick = () => {
    document.getElementById('modal').classList.add('hidden');
    if (cb) cb();
  };
}

// ==================== Canvas ====================
let canvas, ctx, viewCanvas, viewCtx;
let isDrawing = false;
let currentColor = '#000000';
let isEraser = false;
let strokes = []; // برای پخش زنده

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
  [canvas, viewCanvas].forEach((c, idx) => {
    const container = c.parentElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = rect.width * dpr;
    c.height = rect.height * dpr;
    c.style.width = rect.width + 'px';
    c.style.height = rect.height + 'px';
    const context = idx === 0 ? ctx : viewCtx;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.scale(dpr, dpr);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    if (idx === 0) {
      context.fillStyle = '#fff';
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
  if (!gameState.isDrawer) return;
  isDrawing = true;
  const pos = getPos(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  strokes.push({ type: 'start', x: pos.x, y: pos.y, color: currentColor, eraser: isEraser });
}

function draw(e) {
  if (!isDrawing || !gameState.isDrawer) return;
  e.preventDefault();
  const pos = getPos(e);
  ctx.strokeStyle = isEraser ? '#ffffff' : currentColor;
  ctx.lineWidth = isEraser ? 18 : 4;
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  strokes.push({ type: 'draw', x: pos.x, y: pos.y, color: currentColor, eraser: isEraser });
  // پخش زنده روی بوم مشاهده
  replayStrokeOnView({ type: 'draw', x: pos.x, y: pos.y, color: currentColor, eraser: isEraser });
}

function stopDraw() {
  isDrawing = false;
  if (ctx) ctx.beginPath();
  strokes.push({ type: 'end' });
}

function handleTouch(e) {
  e.preventDefault();
  if (e.type === 'touchstart') startDraw(e);
  else if (e.type === 'touchmove') draw(e);
}

function clearCanvas() {
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, rect.width, rect.height);
  strokes = [];
  // پاک کردن بوم مشاهده هم
  if (viewCtx && viewCanvas) {
    const r = viewCanvas.parentElement.getBoundingClientRect();
    viewCtx.fillStyle = '#fff';
    viewCtx.fillRect(0, 0, r.width, r.height);
  }
}

function replayStrokeOnView(s) {
  if (!viewCtx) return;
  if (s.type === 'start') {
    viewCtx.beginPath();
    viewCtx.moveTo(s.x, s.y);
  } else if (s.type === 'draw') {
    viewCtx.strokeStyle = s.eraser ? '#ffffff' : s.color;
    viewCtx.lineWidth = s.eraser ? 18 : 4;
    viewCtx.lineTo(s.x, s.y);
    viewCtx.stroke();
    viewCtx.beginPath();
    viewCtx.moveTo(s.x, s.y);
  }
}

function replayAllStrokes() {
  if (!viewCtx || !viewCanvas) return;
  const r = viewCanvas.parentElement.getBoundingClientRect();
  viewCtx.fillStyle = '#fff';
  viewCtx.fillRect(0, 0, r.width, r.height);
  viewCtx.lineCap = 'round';
  viewCtx.lineJoin = 'round';
  strokes.forEach(s => {
    if (s.type === 'start') {
      viewCtx.beginPath();
      viewCtx.moveTo(s.x, s.y);
    } else if (s.type === 'draw') {
      viewCtx.strokeStyle = s.eraser ? '#ffffff' : s.color;
      viewCtx.lineWidth = s.eraser ? 18 : 4;
      viewCtx.lineTo(s.x, s.y);
      viewCtx.stroke();
      viewCtx.beginPath();
      viewCtx.moveTo(s.x, s.y);
    }
  });
}

// ==================== وضعیت بازی ====================
let gameState = {
  players: [],          // {id, name, avatar, drawCount, score}
  currentDrawerIndex: -1,
  round: 0,
  maxDrawsPerPlayer: 2,
  word: '',
  options: [],
  timeLeft: 30,
  timer: null,
  isDrawer: false,
  guesses: [],          // {playerId, name, correct, time, coins}
  phase: 'lobby'        // lobby | drawing | guessing | result
};

let currentRoom = null;

// ==================== لابی ====================
function renderLobbyPlayers() {
  const grid = document.getElementById('players-grid');
  if (!grid || !currentRoom) return;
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

  const minPlayers = currentRoom.isRandom ? 4 : 2;
  const canStart = currentRoom.players.length >= minPlayers;
  document.getElementById('lobby-hint').textContent = canStart
    ? 'آماده شروع!'
    : `حداقل ${minPlayers} نفر لازم است`;

  const startBtn = document.getElementById('btn-start-game');
  if (startBtn) {
    startBtn.classList.toggle('hidden', !canStart);
    startBtn.disabled = !canStart;
  }
}

function createRoom() {
  const code = Math.random().toString(36).substr(2, 6).toUpperCase();
  currentRoom = {
    code,
    host: player.id,
    players: [{ id: player.id, name: player.name, avatar: player.avatar }],
    isRandom: false
  };
  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');
}

function joinRoom() {
  const code = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (!code || code.length < 4) {
    showModal('خطا', 'کد معتبر وارد کنید');
    return;
  }
  // برای تست: خودت + یک بازیکن فرضی واقعی‌نما (نه ربات بازی)
  // در نسخه واقعی با Supabase بازیکن واقعی می‌آید
  currentRoom = {
    code,
    host: 'other',
    players: [
      { id: 'p_host', name: 'میزبان', avatar: '🦊' },
      { id: player.id, name: player.name, avatar: player.avatar }
    ],
    isRandom: false
  };
  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');
}

function startRandomMatch() {
  // بدون ربات — فقط منتظر بازیکن واقعی
  currentRoom = {
    code: 'RND' + Math.floor(Math.random() * 900 + 100),
    host: player.id,
    players: [{ id: player.id, name: player.name, avatar: player.avatar }],
    isRandom: true
  };
  document.getElementById('lobby-code').textContent = currentRoom.code;
  document.getElementById('lobby-title').textContent = 'در حال پیدا کردن بازیکن واقعی...';
  document.getElementById('lobby-code-box').classList.add('hidden');
  document.getElementById('countdown-box').classList.add('hidden');
  renderLobbyPlayers();
  showScreen('lobby-screen');

  // پیام واضح
  showModal('منتظر بازیکن واقعی', 'فعلاً سیستم مچ‌میکینگ واقعی نیاز به بازیکن آنلاین دارد.\nبرای تست کامل بازی از «اتاق خصوصی» استفاده کن و با دو نفر (یا بیشتر) بازی کن.');
}

// اضافه کردن بازیکن دستی برای تست (در اتاق خصوصی)
function addTestPlayer() {
  if (!currentRoom) return;
  const names = ['سارا','علی','مینا','رضا','نگار','امیر','هستی','پارسا'];
  const used = currentRoom.players.map(p => p.name);
  const available = names.filter(n => !used.includes(n));
  if (available.length === 0 || currentRoom.players.length >= 10) return;
  const name = available[Math.floor(Math.random() * available.length)];
  const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  currentRoom.players.push({
    id: 'p_' + Math.random().toString(36).substr(2, 6),
    name,
    avatar
  });
  renderLobbyPlayers();
}

// ==================== شروع بازی واقعی ====================
function startGame() {
  if (!currentRoom || currentRoom.players.length < (currentRoom.isRandom ? 4 : 2)) return;

  gameState.players = currentRoom.players.map(p => ({
    ...p,
    drawCount: 0,
    score: 0
  }));
  gameState.round = 0;
  gameState.phase = 'drawing';
  player.games++;
  savePlayer();

  nextRound();
}

function nextRound() {
  // پیدا کردن کسی که هنوز کمتر از ۲ بار نقاشی کرده
  const available = gameState.players.filter(p => p.drawCount < gameState.maxDrawsPerPlayer);
  if (available.length === 0) {
    endGame();
    return;
  }

  // انتخاب رندوم نقاش
  const drawer = available[Math.floor(Math.random() * available.length)];
  gameState.currentDrawerIndex = gameState.players.findIndex(p => p.id === drawer.id);
  gameState.players[gameState.currentDrawerIndex].drawCount++;
  gameState.round++;
  gameState.word = getRandomWord();
  gameState.options = generateOptions(gameState.word);
  gameState.guesses = [];
  gameState.timeLeft = 30;
  strokes = [];
  gameState.isDrawer = (drawer.id === player.id);

  document.getElementById('round-text').textContent = `راند ${gameState.round}`;
  clearInterval(gameState.timer);

  showScreen('game-screen');
  document.getElementById('round-result').classList.add('hidden');

  if (gameState.isDrawer) {
    // تو نقاش هستی
    document.getElementById('drawer-view').classList.remove('hidden');
    document.getElementById('guesser-view').classList.add('hidden');
    document.getElementById('secret-word').textContent = gameState.word;
    renderDrawTools();
    setTimeout(() => {
      resizeCanvas();
      clearCanvas();
    }, 80);
  } else {
    // تو حدس می‌زنی
    document.getElementById('drawer-view').classList.add('hidden');
    document.getElementById('guesser-view').classList.remove('hidden');
    document.getElementById('guesser-status').textContent = `${drawer.name} در حال نقاشی است...`;
    renderOptions();
    setTimeout(() => {
      resizeCanvas();
      if (viewCtx) {
        const r = viewCanvas.parentElement.getBoundingClientRect();
        viewCtx.fillStyle = '#fff';
        viewCtx.fillRect(0, 0, r.width, r.height);
      }
    }, 80);
  }

  // تایمر
  updateTimerDisplay();
  gameState.timer = setInterval(() => {
    gameState.timeLeft--;
    updateTimerDisplay();
    if (gameState.timeLeft <= 0) {
      clearInterval(gameState.timer);
      finishRound();
    }
  }, 1000);
}

function renderDrawTools() {
  const tools = document.getElementById('draw-tools');
  tools.innerHTML = '';
  player.ownedColors.forEach(color => {
    const btn = document.createElement('button');
    btn.className = 'tool-btn' + (color === currentColor ? ' active' : '');
    btn.style.background = color;
    btn.onclick = () => {
      currentColor = color;
      isEraser = false;
      tools.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    };
    tools.appendChild(btn);
  });
  // پاک‌کن و پاک کردن
  const eraser = document.createElement('button');
  eraser.className = 'tool-btn';
  eraser.textContent = '🧹';
  eraser.onclick = () => {
    isEraser = true;
    tools.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    eraser.classList.add('active');
  };
  tools.appendChild(eraser);

  const clearBtn = document.createElement('button');
  clearBtn.className = 'tool-btn';
  clearBtn.textContent = '🗑️';
  clearBtn.onclick = clearCanvas;
  tools.appendChild(clearBtn);
}

function renderOptions() {
  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';
  gameState.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.onclick = () => selectGuess(opt, btn);
    grid.appendChild(btn);
  });
}

function selectGuess(selected, btn) {
  if (gameState.phase === 'result') return;
  // فقط یک بار می‌تونه حدس بزنه
  if (gameState.guesses.find(g => g.playerId === player.id)) return;

  const correct = selected === gameState.word;
  const timeTaken = 30 - gameState.timeLeft;

  let coinsEarned = 0;
  if (correct) {
    if (timeTaken <= 10) coinsEarned = 10;
    else if (timeTaken <= 20) coinsEarned = 5;
    else coinsEarned = 2;
    player.coins += coinsEarned;
    savePlayer();
  }

  gameState.guesses.push({
    playerId: player.id,
    name: player.name,
    correct,
    time: timeTaken,
    coins: coinsEarned
  });

  // غیرفعال کردن دکمه‌ها
  document.querySelectorAll('.option-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === gameState.word) b.classList.add('correct');
  });
  if (!correct) btn.classList.add('wrong');

  document.getElementById('guesser-status').textContent = correct
    ? `آفرین! +${coinsEarned} سکه`
    : 'اشتباه بود';

  // اگر همه حدس زدن یا زمان تموم شد
  // فعلاً بعد از حدس تو صبر می‌کنیم تا تایمر تموم بشه یا دستی تموم کنیم
}

function finishRound() {
  clearInterval(gameState.timer);
  gameState.phase = 'result';

  // محاسبه سکه نقاش
  const correctCount = gameState.guesses.filter(g => g.correct).length;
  let drawerCoins = 0;
  if (correctCount === 1) drawerCoins = 1;
  else if (correctCount === 2) drawerCoins = 5;
  else if (correctCount >= 4) drawerCoins = 20;
  else if (correctCount === 3) drawerCoins = 10;

  const drawer = gameState.players[gameState.currentDrawerIndex];
  if (drawer && drawer.id === player.id) {
    player.coins += drawerCoins;
    savePlayer();
  }

  // نمایش نتیجه
  document.getElementById('drawer-view').classList.add('hidden');
  document.getElementById('guesser-view').classList.add('hidden');
  document.getElementById('round-result').classList.remove('hidden');

  document.getElementById('result-title').textContent = `راند ${gameState.round} تمام شد`;
  document.getElementById('result-word').textContent = `کلمه درست: ${gameState.word}`;

  let html = '';
  if (gameState.guesses.length === 0) {
    html = '<div class="row"><span>هیچ‌کس حدس نزد</span></div>';
  } else {
    gameState.guesses.forEach(g => {
      html += `<div class="row ${g.correct ? 'correct-guess' : 'wrong-guess'}">
        <span>${g.name}</span>
        <span>${g.correct ? `✓ ${g.time}ثانیه (+${g.coins})` : '✗ اشتباه'}</span>
      </div>`;
    });
  }
  if (drawerCoins > 0) {
    html += `<div class="row" style="margin-top:8px;color:#f1c40f">نقاش (${drawer.name}): +${drawerCoins} سکه</div>`;
  }
  document.getElementById('result-scores').innerHTML = html;
}

function endGame() {
  // پیدا کردن برنده
  let maxScore = -1;
  let winner = null;
  gameState.players.forEach(p => {
    if (p.score > maxScore) {
      maxScore = p.score;
      winner = p;
    }
  });
  if (winner && winner.id === player.id) {
    player.wins++;
    savePlayer();
  }

  showModal('بازی تمام شد!', `همه بازیکن‌ها دو بار نقاشی کردند.\nسکه فعلی شما: ${player.coins}`, () => {
    currentRoom = null;
    showScreen('main-menu');
    updateUIStats();
  });
}

function updateTimerDisplay() {
  const el = document.getElementById('timer');
  if (el) el.textContent = gameState.timeLeft;
  const box = el ? el.parentElement : null;
  if (box) {
    if (gameState.timeLeft <= 10) box.classList.add('warning');
    else box.classList.remove('warning');
  }
}

// ==================== فروشگاه ====================
const SHOP_COLORS = [
  { id: '#000000', name: 'مشکی', price: 0 },
  { id: '#e74c3c', name: 'قرمز', price: 0 },
  { id: '#3498db', name: 'آبی', price: 0 },
  { id: '#2ecc71', name: 'سبز', price: 0 },
  { id: '#f1c40f', name: 'زرد', price: 25 },
  { id: '#9b59b6', name: 'بنفش', price: 40 },
  { id: '#e67e22', name: 'نارنجی', price: 30 },
  { id: '#1abc9c', name: 'فیروزه‌ای', price: 40 },
  { id: '#e91e63', name: 'صورتی', price: 50 },
  { id: '#795548', name: 'قهوه‌ای', price: 30 }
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
      <button class="buy-btn" ${owned ? 'disabled' : ''}>${owned ? 'دارید' : 'خرید'}</button>
    `;
    if (!owned) {
      div.querySelector('.buy-btn').onclick = () => {
        if (player.coins < item.price) {
          showModal('سکه کافی نیست', `نیاز به ${item.price} سکه دارید`);
          return;
        }
        player.coins -= item.price;
        player.ownedColors.push(item.id);
        savePlayer();
        renderShop();
      };
    }
    list.appendChild(div);
  });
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
  }, 1000);

  // ورود اسم
  document.getElementById('btn-set-name').addEventListener('click', () => {
    const name = document.getElementById('username-input').value.trim();
    const err = document.getElementById('username-error');
    if (!name || name.length < 2) {
      err.textContent = 'حداقل ۲ حرف وارد کنید';
      err.classList.remove('hidden');
      return;
    }
    const taken = getTakenNames();
    if (taken.includes(name) && name !== player.name) {
      err.textContent = 'این اسم قبلاً گرفته شده';
      err.classList.remove('hidden');
      return;
    }
    player.name = name;
    addTakenName(name);
    savePlayer();
    err.classList.add('hidden');
    showScreen('main-menu');
    updateUIStats();
  });

  // منو
  document.getElementById('btn-random-match').addEventListener('click', startRandomMatch);
  document.getElementById('btn-private-room').addEventListener('click', () => showScreen('private-menu'));
  document.getElementById('btn-shop').addEventListener('click', () => { renderShop(); showScreen('shop-screen'); });
  document.getElementById('btn-settings').addEventListener('click', () => { renderSettings(); showScreen('settings-screen'); });

  // برگشت
  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.id === 'leave-room-btn') {
        clearInterval(gameState.timer);
        currentRoom = null;
        showScreen('main-menu');
        return;
      }
      showScreen(btn.dataset.back || 'main-menu');
    });
  });

  document.getElementById('btn-create-room').addEventListener('click', createRoom);
  document.getElementById('btn-join-room').addEventListener('click', joinRoom);

  // دکمه شروع بازی در لابی
  const startBtn = document.getElementById('btn-start-game');
  if (startBtn) {
    startBtn.addEventListener('click', startGame);
  }

  // دکمه اضافه کردن بازیکن تست (برای اینکه بشه بازی کرد)
  // یک دکمه مخفی در لابی اضافه می‌کنیم
  setTimeout(() => {
    const lobby = document.querySelector('.lobby-content');
    if (lobby && !document.getElementById('btn-add-player')) {
      const btn = document.createElement('button');
      btn.id = 'btn-add-player';
      btn.className = 'menu-btn secondary';
      btn.style.marginTop = '8px';
      btn.textContent = '+ اضافه کردن بازیکن (برای تست)';
      btn.onclick = addTestPlayer;
      lobby.appendChild(btn);
    }
  }, 500);

  document.getElementById('btn-next-round').addEventListener('click', () => {
    // راند بعدی یا تموم
    const available = gameState.players.filter(p => p.drawCount < gameState.maxDrawsPerPlayer);
    if (available.length === 0) {
      endGame();
    } else {
      nextRound();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
