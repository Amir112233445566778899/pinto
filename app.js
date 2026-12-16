// ==================== پینتو - نسخه آنلاین واقعی ====================

const SUPABASE_URL = 'https://pbwvjcfdxuirdgzqhscb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9fastc6I3YWMAD2VTL0oig_mpGT9kH6';

let supabaseClient = null;
try {
  if (window.supabase && window.supabase.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase connected');
  }
} catch (e) {
  console.error('Supabase error', e);
}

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
  if (!game.isDrawer) return;
  isDrawing = true;
  const pos = getPos(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  broadcast('stroke', { type: 'start', x: pos.x, y: pos.y, color: currentColor, eraser: isEraser });
}

function draw(e) {
  if (!isDrawing || !game.isDrawer) return;
  e.preventDefault();
  const pos = getPos(e);
  ctx.strokeStyle = isEraser ? '#ffffff' : currentColor;
  ctx.lineWidth = isEraser ? 18 : 4;
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  broadcast('stroke', { type: 'draw', x: pos.x, y: pos.y, color: currentColor, eraser: isEraser });
}

function stopDraw() {
  isDrawing = false;
  if (ctx) ctx.beginPath();
  if (game.isDrawer) broadcast('stroke', { type: 'end' });
}

function handleTouch(e) {
  e.preventDefault();
  if (e.type === 'touchstart') startDraw(e);
  else if (e.type === 'touchmove') draw(e);
}

function clearCanvasLocal() {
  if (!canvas || !ctx) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, rect.width, rect.height);
  if (viewCtx && viewCanvas) {
    const r = viewCanvas.parentElement.getBoundingClientRect();
    viewCtx.fillStyle = '#fff';
    viewCtx.fillRect(0, 0, r.width, r.height);
  }
}

function applyStroke(s) {
  if (!viewCtx) return;
  if (s.type === 'start') {
    viewCtx.beginPath();
    viewCtx.moveTo(s.x, s.y);
  } else if (s.type === 'draw') {
    viewCtx.strokeStyle = s.eraser ? '#ffffff' : (s.color || '#000');
    viewCtx.lineWidth = s.eraser ? 18 : 4;
    viewCtx.lineTo(s.x, s.y);
    viewCtx.stroke();
    viewCtx.beginPath();
    viewCtx.moveTo(s.x, s.y);
  } else if (s.type === 'clear') {
    const r = viewCanvas.parentElement.getBoundingClientRect();
    viewCtx.fillStyle = '#fff';
    viewCtx.fillRect(0, 0, r.width, r.height);
  }
}

// ==================== Realtime ====================
let channel = null;
let currentRoom = null;

const game = {
  players: [],
  drawerId: null,
  isDrawer: false,
  word: '',
  options: [],
  round: 0,
  timeLeft: 30,
  timer: null,
  guesses: [],
  drawCounts: {},
  phase: 'lobby'
};

function broadcast(event, payload) {
  if (!channel) return;
  channel.send({
    type: 'broadcast',
    event,
    payload: { ...payload, from: player.id }
  });
}

async function joinChannel(code) {
  if (!supabaseClient) {
    showModal('خطا', 'اتصال به سرور برقرار نشد. اینترنت را چک کن.');
    return false;
  }

  // ترک کانال قبلی
  if (channel) {
    await supabaseClient.removeChannel(channel);
    channel = null;
  }

  channel = supabaseClient.channel('room:' + code, {
    config: { presence: { key: player.id } }
  });

  // حضور بازیکنان
  channel.on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState();
    const list = [];
    Object.values(state).forEach(arr => {
      arr.forEach(p => list.push(p));
    });
    // حذف تکراری
    const unique = [];
    const seen = new Set();
    list.forEach(p => {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        unique.push(p);
      }
    });
    currentRoom.players = unique;
    renderLobbyPlayers();
  });

  channel.on('presence', { event: 'join' }, ({ newPresences }) => {
    console.log('Player joined', newPresences);
  });

  channel.on('presence', { event: 'leave' }, ({ leftPresences }) => {
    console.log('Player left', leftPresences);
  });

  // رویدادهای بازی
  channel.on('broadcast', { event: 'start_game' }, ({ payload }) => {
    if (payload.from === player.id) return;
    onGameStart(payload);
  });

  channel.on('broadcast', { event: 'new_round' }, ({ payload }) => {
    onNewRound(payload);
  });

  channel.on('broadcast', { event: 'stroke' }, ({ payload }) => {
    if (payload.from === player.id) return;
    applyStroke(payload);
  });

  channel.on('broadcast', { event: 'clear_canvas' }, ({ payload }) => {
    if (payload.from === player.id) return;
    applyStroke({ type: 'clear' });
  });

  channel.on('broadcast', { event: 'guess' }, ({ payload }) => {
    if (payload.from === player.id) return;
    onRemoteGuess(payload);
  });

  channel.on('broadcast', { event: 'round_end' }, ({ payload }) => {
    onRoundEnd(payload);
  });

  channel.on('broadcast', { event: 'request_state' }, ({ payload }) => {
    // اگر میزبان هستیم، وضعیت فعلی را بفرست
    if (currentRoom && currentRoom.host === player.id && game.phase !== 'lobby') {
      // بعداً می‌توان state کامل فرستاد
    }
  });

  const status = await channel.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await channel.track({
        id: player.id,
        name: player.name,
        avatar: player.avatar
      });
    }
  });

  return true;
}

function leaveChannel() {
  if (channel) {
    supabaseClient.removeChannel(channel);
    channel = null;
  }
  currentRoom = null;
  clearInterval(game.timer);
}

// ==================== لابی ====================
function renderLobbyPlayers() {
  const grid = document.getElementById('players-grid');
  if (!grid || !currentRoom) return;
  grid.innerHTML = '';

  const players = currentRoom.players || [];
  const maxSlots = 10;

  for (let i = 0; i < maxSlots; i++) {
    const p = players[i];
    const div = document.createElement('div');
    div.className = 'player-slot' + (p ? ' filled' : '');
    div.innerHTML = `
      <div class="slot-avatar">${p ? p.avatar : '?'}</div>
      <div class="slot-name">${p ? p.name : 'خالی'}</div>
    `;
    grid.appendChild(div);
  }

  document.getElementById('player-count').textContent = `${players.length} / ۱۰`;

  const minPlayers = currentRoom.isRandom ? 4 : 2;
  const canStart = players.length >= minPlayers;
  document.getElementById('lobby-hint').textContent = canStart
    ? (currentRoom.host === player.id ? 'می‌تونی بازی را شروع کنی' : 'منتظر میزبان برای شروع...')
    : `حداقل ${minPlayers} نفر لازم است (${players.length} نفر حاضر)`;

  const startBtn = document.getElementById('btn-start-game');
  if (startBtn) {
    // فقط میزبان می‌تواند شروع کند
    const show = canStart && currentRoom.host === player.id;
    startBtn.classList.toggle('hidden', !show);
  }
}

async function createRoom() {
  if (!supabaseClient) {
    showModal('خطا', 'اتصال به سرور برقرار نیست');
    return;
  }
  const code = Math.random().toString(36).substr(2, 6).toUpperCase();
  currentRoom = {
    code,
    host: player.id,
    players: [],
    isRandom: false
  };

  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  showScreen('lobby-screen');

  const ok = await joinChannel(code);
  if (!ok) return;

  showModal('اتاق ساخته شد', `کد اتاق: ${code}\nاین کد را برای دوستت بفرست تا وارد شود.`);
}

async function joinRoom() {
  const code = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (!code || code.length < 4) {
    showModal('خطا', 'کد معتبر وارد کنید');
    return;
  }

  currentRoom = {
    code,
    host: null, // بعداً مشخص می‌شود
    players: [],
    isRandom: false
  };

  document.getElementById('lobby-code').textContent = code;
  document.getElementById('lobby-title').textContent = 'اتاق خصوصی';
  document.getElementById('lobby-code-box').classList.remove('hidden');
  showScreen('lobby-screen');

  const ok = await joinChannel(code);
  if (!ok) return;
}

async function startRandomMatch() {
  // برای رندوم فعلاً از همان سیستم اتاق استفاده می‌کنیم
  // در نسخه‌های بعدی مچ‌میکینگ واقعی اضافه می‌شود
  showModal('رندوم', 'فعلاً از اتاق خصوصی استفاده کنید.\nکد اتاق را با دوستانت به اشتراک بگذارید تا با هم بازی کنید.\n\nمچ‌میکینگ خودکار به زودی اضافه می‌شود.');
}

// ==================== منطق بازی ====================
function startGameAsHost() {
  if (!currentRoom || currentRoom.host !== player.id) return;
  const players = currentRoom.players || [];
  const minP = currentRoom.isRandom ? 4 : 2;
  if (players.length < minP) return;

  const drawCounts = {};
  players.forEach(p => drawCounts[p.id] = 0);

  const payload = {
    players: players,
    drawCounts
  };

  broadcast('start_game', payload);
  onGameStart(payload);
}

function onGameStart(payload) {
  game.players = payload.players;
  game.drawCounts = payload.drawCounts || {};
  game.round = 0;
  game.phase = 'playing';
  player.games++;
  savePlayer();

  // اگر میزبان هستیم، اولین راند را شروع کن
  if (currentRoom.host === player.id) {
    setTimeout(() => startNewRound(), 500);
  }
}

function startNewRound() {
  // فقط میزبان راند جدید را شروع می‌کند
  if (currentRoom.host !== player.id) return;

  // پیدا کردن کسانی که کمتر از ۲ بار نقاشی کرده‌اند
  const available = game.players.filter(p => (game.drawCounts[p.id] || 0) < 2);
  if (available.length === 0) {
    broadcast('round_end', { final: true });
    endGameLocal();
    return;
  }

  const drawer = available[Math.floor(Math.random() * available.length)];
  game.drawCounts[drawer.id] = (game.drawCounts[drawer.id] || 0) + 1;
  game.round++;

  const word = getRandomWord();
  const options = generateOptions(word);

  const payload = {
    drawerId: drawer.id,
    drawerName: drawer.name,
    round: game.round,
    options,
    // کلمه فقط برای نقاش فرستاده می‌شود (در واقعیت بهتر است جدا باشد، فعلاً همه می‌بینند ولی فقط نقاش استفاده می‌کند)
    word,
    drawCounts: game.drawCounts
  };

  broadcast('new_round', payload);
  onNewRound(payload);
}

function onNewRound(payload) {
  clearInterval(game.timer);
  game.drawerId = payload.drawerId;
  game.isDrawer = (payload.drawerId === player.id);
  game.word = payload.word;
  game.options = payload.options;
  game.round = payload.round;
  game.drawCounts = payload.drawCounts || game.drawCounts;
  game.guesses = [];
  game.timeLeft = 30;
  game.phase = 'drawing';

  document.getElementById('round-text').textContent = `راند ${game.round}`;
  showScreen('game-screen');
  document.getElementById('round-result').classList.add('hidden');

  clearCanvasLocal();

  if (game.isDrawer) {
    document.getElementById('drawer-view').classList.remove('hidden');
    document.getElementById('guesser-view').classList.add('hidden');
    document.getElementById('secret-word').textContent = game.word;
    renderDrawTools();
    setTimeout(() => { resizeCanvas(); clearCanvasLocal(); }, 100);
  } else {
    document.getElementById('drawer-view').classList.add('hidden');
    document.getElementById('guesser-view').classList.remove('hidden');
    document.getElementById('guesser-status').textContent = `${payload.drawerName || 'نقاش'} در حال نقاشی است...`;
    renderOptions();
    setTimeout(() => {
      resizeCanvas();
      if (viewCtx) {
        const r = viewCanvas.parentElement.getBoundingClientRect();
        viewCtx.fillStyle = '#fff';
        viewCtx.fillRect(0, 0, r.width, r.height);
      }
    }, 100);
  }

  updateTimerDisplay();
  game.timer = setInterval(() => {
    game.timeLeft--;
    updateTimerDisplay();
    if (game.timeLeft <= 0) {
      clearInterval(game.timer);
      // میزبان راند را تمام می‌کند
      if (currentRoom.host === player.id) {
        finishRoundAsHost();
      }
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
  clearBtn.onclick = () => {
    clearCanvasLocal();
    broadcast('clear_canvas', {});
  };
  tools.appendChild(clearBtn);
}

function renderOptions() {
  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';
  game.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.onclick = () => makeGuess(opt, btn);
    grid.appendChild(btn);
  });
}

function makeGuess(selected, btn) {
  if (game.guesses.find(g => g.playerId === player.id)) return;
  if (game.isDrawer) return;

  const correct = selected === game.word;
  const timeTaken = 30 - game.timeLeft;
  let coins = 0;
  if (correct) {
    if (timeTaken <= 10) coins = 10;
    else if (timeTaken <= 20) coins = 5;
    else coins = 2;
    player.coins += coins;
    savePlayer();
  }

  const guessData = {
    playerId: player.id,
    name: player.name,
    correct,
    time: timeTaken,
    coins,
    selected
  };

  game.guesses.push(guessData);
  broadcast('guess', guessData);

  document.querySelectorAll('.option-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === game.word) b.classList.add('correct');
  });
  if (!correct) btn.classList.add('wrong');
  else btn.classList.add('correct');

  document.getElementById('guesser-status').textContent = correct ? `آفرین! +${coins} سکه` : 'اشتباه بود';
}

function onRemoteGuess(payload) {
  if (!game.guesses.find(g => g.playerId === payload.playerId)) {
    game.guesses.push(payload);
  }
}

function finishRoundAsHost() {
  // محاسبه سکه نقاش
  const correctCount = game.guesses.filter(g => g.correct).length;
  let drawerCoins = 0;
  if (correctCount === 1) drawerCoins = 1;
  else if (correctCount === 2) drawerCoins = 5;
  else if (correctCount === 3) drawerCoins = 10;
  else if (correctCount >= 4) drawerCoins = 20;

  const payload = {
    guesses: game.guesses,
    word: game.word,
    drawerId: game.drawerId,
    drawerCoins,
    final: false
  };

  broadcast('round_end', payload);
  onRoundEnd(payload);
}

function onRoundEnd(payload) {
  clearInterval(game.timer);
  game.phase = 'result';

  if (payload.drawerId === player.id && payload.drawerCoins > 0) {
    player.coins += payload.drawerCoins;
    savePlayer();
  }

  document.getElementById('drawer-view').classList.add('hidden');
  document.getElementById('guesser-view').classList.add('hidden');
  document.getElementById('round-result').classList.remove('hidden');

  document.getElementById('result-title').textContent = `راند ${game.round} تمام شد`;
  document.getElementById('result-word').textContent = `کلمه درست: ${payload.word}`;

  let html = '';
  if (!payload.guesses || payload.guesses.length === 0) {
    html = '<div class="row"><span>هیچ‌کس حدس نزد</span></div>';
  } else {
    payload.guesses.forEach(g => {
      html += `<div class="row ${g.correct ? 'correct-guess' : 'wrong-guess'}">
        <span>${g.name}</span>
        <span>${g.correct ? `✓ ${g.time}ث +${g.coins}` : '✗'}</span>
      </div>`;
    });
  }
  if (payload.drawerCoins > 0) {
    html += `<div class="row" style="margin-top:8px;color:#f1c40f">نقاش: +${payload.drawerCoins} سکه</div>`;
  }
  document.getElementById('result-scores').innerHTML = html;

  if (payload.final) {
    setTimeout(() => endGameLocal(), 1500);
  }
}

function endGameLocal() {
  showModal('بازی تمام شد', `همه بازیکن‌ها دو بار نقاشی کردند.\nسکه شما: ${player.coins}`, () => {
    leaveChannel();
    showScreen('main-menu');
    updateUIStats();
  });
}

function updateTimerDisplay() {
  const el = document.getElementById('timer');
  if (el) el.textContent = game.timeLeft;
  if (el && el.parentElement) {
    el.parentElement.classList.toggle('warning', game.timeLeft <= 10);
  }
}

// ==================== فروشگاه و تنظیمات ====================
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
          showModal('سکه کافی نیست', `نیاز به ${item.price} سکه`);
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
    if (!player.name) showScreen('login-screen');
    else {
      showScreen('main-menu');
      updateUIStats();
    }
    initCanvas();
  }, 900);

  document.getElementById('btn-set-name').addEventListener('click', () => {
    const name = document.getElementById('username-input').value.trim();
    const err = document.getElementById('username-error');
    if (!name || name.length < 2) {
      err.textContent = 'حداقل ۲ حرف';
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

  document.getElementById('btn-random-match').addEventListener('click', startRandomMatch);
  document.getElementById('btn-private-room').addEventListener('click', () => showScreen('private-menu'));
  document.getElementById('btn-shop').addEventListener('click', () => { renderShop(); showScreen('shop-screen'); });
  document.getElementById('btn-settings').addEventListener('click', () => { renderSettings(); showScreen('settings-screen'); });

  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.id === 'leave-room-btn') {
        leaveChannel();
        showScreen('main-menu');
        return;
      }
      showScreen(btn.dataset.back || 'main-menu');
    });
  });

  document.getElementById('btn-create-room').addEventListener('click', createRoom);
  document.getElementById('btn-join-room').addEventListener('click', joinRoom);

  const startBtn = document.getElementById('btn-start-game');
  if (startBtn) startBtn.addEventListener('click', startGameAsHost);

  document.getElementById('btn-next-round').addEventListener('click', () => {
    // فقط میزبان راند بعدی را شروع می‌کند
    if (currentRoom && currentRoom.host === player.id) {
      startNewRound();
    } else {
      showModal('صبر کنید', 'منتظر میزبان برای شروع راند بعدی باشید');
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
