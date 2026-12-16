// ==================== پینتو - نسخه ۱.۰ ====================

// تنظیمات Supabase
const SUPABASE_URL = 'https://pbwvjcfdxuirdgzqhscb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9fastc6I3YWMAD2VTL0oig_mpGT9kH6';

let supabaseClient = null;
try {
  if (window.supabase && window.supabase.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase آماده است');
  } else {
    console.warn('کتابخانه Supabase لود نشده، حالت آفلاین فعال است');
  }
} catch (e) {
  console.warn('خطا در اتصال به Supabase، حالت آفلاین فعال است', e);
}

// ==================== وضعیت بازیکن ====================
const player = {
  id: localStorage.getItem('pinto_id') || generateId(),
  name: localStorage.getItem('pinto_name') || 'مهمان',
  coins: parseInt(localStorage.getItem('pinto_coins') || '0'),
  xp: parseInt(localStorage.getItem('pinto_xp') || '0'),
  games: parseInt(localStorage.getItem('pinto_games') || '0')
};

function savePlayer() {
  localStorage.setItem('pinto_id', player.id);
  localStorage.setItem('pinto_name', player.name);
  localStorage.setItem('pinto_coins', player.coins);
  localStorage.setItem('pinto_xp', player.xp);
  localStorage.setItem('pinto_games', player.games);
  updateUIStats();
}

function generateId() {
  return 'p_' + Math.random().toString(36).substr(2, 9);
}

function updateUIStats() {
  document.getElementById('coin-count').textContent = player.coins;
  document.getElementById('xp-count').textContent = player.xp;
  document.getElementById('profile-coins').textContent = player.coins;
  document.getElementById('profile-xp').textContent = player.xp;
  document.getElementById('profile-games').textContent = player.games;
  document.getElementById('player-name').textContent = player.name;
  document.getElementById('game-coins').textContent = player.coins;
}

// ==================== مدیریت صفحات ====================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(id);
  if (screen) screen.classList.add('active');
}

function showModal(title, message, callback) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-message').textContent = message;
  document.getElementById('modal').classList.remove('hidden');
  const okBtn = document.getElementById('modal-ok');
  okBtn.onclick = () => {
    document.getElementById('modal').classList.add('hidden');
    if (callback) callback();
  };
}

// ==================== نقاشی (Canvas) ====================
let canvas, ctx, viewCanvas, viewCtx;
let isDrawing = false;
let currentColor = '#000000';
let lineWidth = 4;
let isEraser = false;

function initCanvas() {
  canvas = document.getElementById('draw-canvas');
  ctx = canvas.getContext('2d');
  viewCanvas = document.getElementById('view-canvas');
  viewCtx = viewCanvas.getContext('2d');

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // رویدادهای لمسی و موس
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

  // برای بوم نقاشی
  const drawContainer = canvas.parentElement;
  if (drawContainer) {
    const rect = drawContainer.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
  }

  // برای بوم مشاهده
  const viewContainer = viewCanvas.parentElement;
  if (viewContainer) {
    const rect = viewContainer.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    viewCanvas.width = rect.width * dpr;
    viewCanvas.height = rect.height * dpr;
    viewCanvas.style.width = rect.width + 'px';
    viewCanvas.style.height = rect.height + 'px';

    viewCtx.setTransform(1, 0, 0, 1, 0, 0);
    viewCtx.scale(dpr, dpr);
    viewCtx.lineCap = 'round';
    viewCtx.lineJoin = 'round';
  }
}

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  if (e.touches) {
    return {
      x: e.touches[0].clientX - rect.left,
      y: e.touches[0].clientY - rect.top
    };
  }
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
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
  ctx.lineWidth = isEraser ? 20 : lineWidth;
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

function setColor(color, btnElement) {
  currentColor = color;
  isEraser = false;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');
}

// ==================== حالت تک‌نفره ====================
let soloState = {
  word: '',
  options: [],
  timeLeft: 30,
  timerInterval: null,
  answered: false,
  isDrawingPhase: true // در تک‌نفره اول AI می‌کشد، بعد بازیکن حدس می‌زند
};

function startSolo() {
  player.games++;
  savePlayer();

  soloState.word = getRandomWord();
  soloState.options = generateOptions(soloState.word);
  soloState.timeLeft = 30;
  soloState.answered = false;
  soloState.isDrawingPhase = false; // در نسخه اول: بازیکن حدس می‌زند و یک نقاشی ساده نشان داده می‌شود

  showScreen('game-screen');
  document.getElementById('drawer-view').classList.add('hidden');
  document.getElementById('guesser-view').classList.remove('hidden');
  document.getElementById('round-result').classList.add('hidden');
  document.getElementById('round-text').textContent = 'تک‌نفره';

  // کمی صبر برای رندر شدن صفحه و سایز صحیح canvas
  setTimeout(() => {
    resizeCanvas();
    drawAIPlaceholder();
  }, 100);

  // ساخت گزینه‌ها
  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';
  soloState.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.onclick = () => selectOption(opt, btn);
    grid.appendChild(btn);
  });

  document.getElementById('guesser-status').textContent = 'کلمه را حدس بزنید!';

  // تایمر
  clearInterval(soloState.timerInterval);
  updateTimerDisplay();
  soloState.timerInterval = setInterval(() => {
    soloState.timeLeft--;
    updateTimerDisplay();
    if (soloState.timeLeft <= 0) {
      clearInterval(soloState.timerInterval);
      endSoloRound(null);
    }
  }, 1000);
}

function drawAIPlaceholder() {
  // یک نقاشی ساده نمادین برای نسخه اول
  // در نسخه‌های بعدی می‌توانیم نقاشی واقعی‌تر با مسیرهای از پیش تعریف‌شده بسازیم
  if (!viewCanvas || !viewCtx) return;

  const rect = viewCanvas.parentElement.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  viewCtx.fillStyle = '#ffffff';
  viewCtx.fillRect(0, 0, w, h);

  viewCtx.strokeStyle = '#333333';
  viewCtx.lineWidth = 3;
  viewCtx.lineCap = 'round';
  viewCtx.lineJoin = 'round';

  const cx = w / 2;
  const cy = h / 2 - 30;

  // سر
  viewCtx.beginPath();
  viewCtx.arc(cx, cy - 40, 35, 0, Math.PI * 2);
  viewCtx.stroke();

  // بدن
  viewCtx.beginPath();
  viewCtx.moveTo(cx, cy - 5);
  viewCtx.lineTo(cx, cy + 70);
  viewCtx.stroke();

  // دست‌ها
  viewCtx.beginPath();
  viewCtx.moveTo(cx, cy + 20);
  viewCtx.lineTo(cx - 45, cy + 50);
  viewCtx.moveTo(cx, cy + 20);
  viewCtx.lineTo(cx + 45, cy + 50);
  viewCtx.stroke();

  // پاها
  viewCtx.beginPath();
  viewCtx.moveTo(cx, cy + 70);
  viewCtx.lineTo(cx - 35, cy + 120);
  viewCtx.moveTo(cx, cy + 70);
  viewCtx.lineTo(cx + 35, cy + 120);
  viewCtx.stroke();

  // متن
  viewCtx.fillStyle = '#888888';
  viewCtx.font = 'bold 16px Vazirmatn';
  viewCtx.textAlign = 'center';
  viewCtx.fillText('نقاشی هوش مصنوعی', cx, h - 40);
  viewCtx.font = '13px Vazirmatn';
  viewCtx.fillText('(نسخه آزمایشی - به زودی واقعی‌تر می‌شود)', cx, h - 18);
}

function selectOption(selected, btn) {
  if (soloState.answered) return;
  soloState.answered = true;
  clearInterval(soloState.timerInterval);

  const buttons = document.querySelectorAll('.option-btn');
  buttons.forEach(b => {
    b.disabled = true;
    if (b.textContent === soloState.word) {
      b.classList.add('correct');
    }
  });

  if (selected === soloState.word) {
    btn.classList.add('correct');
    // امتیاز بر اساس زمان باقی‌مانده
    let reward = 0;
    if (soloState.timeLeft >= 20) reward = 10;
    else if (soloState.timeLeft >= 10) reward = 5;
    else reward = 2;

    player.coins += reward;
    player.xp += 3;
    savePlayer();
    document.getElementById('guesser-status').textContent = `آفرین! +${reward} سکه`;
  } else {
    btn.classList.add('wrong');
    document.getElementById('guesser-status').textContent = 'اشتباه بود!';
  }

  setTimeout(() => endSoloRound(selected), 1200);
}

function endSoloRound(selected) {
  document.getElementById('guesser-view').classList.add('hidden');
  document.getElementById('round-result').classList.remove('hidden');

  document.getElementById('result-title').textContent = selected === soloState.word ? 'درست حدس زدی! 🎉' : 'اشتباه بود';
  document.getElementById('result-word').textContent = `کلمه درست: ${soloState.word}`;
  document.getElementById('result-scores').innerHTML = selected === soloState.word
    ? `<p>سکه فعلی شما: ${player.coins}</p>`
    : `<p>سکه فعلی شما: ${player.coins}</p>`;
}

function updateTimerDisplay() {
  const el = document.getElementById('timer');
  el.textContent = soloState.timeLeft;
  if (soloState.timeLeft <= 10) {
    el.parentElement.classList.add('warning');
  } else {
    el.parentElement.classList.remove('warning');
  }
}

// ==================== آنلاین (ساختار اولیه) ====================
let currentRoom = null;

function createRoom() {
  const code = Math.random().toString(36).substr(2, 6).toUpperCase();
  currentRoom = {
    code,
    host: player.id,
    players: [{ id: player.id, name: player.name, isHost: true }],
    status: 'lobby'
  };

  document.getElementById('lobby-code').textContent = code;
  renderPlayers();
  showScreen('lobby-screen');
  showModal('اتاق ساخته شد', `کد اتاق: ${code}\nاین کد را برای دوستانت بفرست.`);
}

function joinRoom() {
  const code = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (!code || code.length < 4) {
    showModal('خطا', 'لطفاً یک کد معتبر وارد کنید.');
    return;
  }

  // در نسخه اول فقط شبیه‌سازی
  currentRoom = {
    code,
    host: 'other',
    players: [
      { id: 'other', name: 'میزبان', isHost: true },
      { id: player.id, name: player.name, isHost: false }
    ],
    status: 'lobby'
  };

  document.getElementById('lobby-code').textContent = code;
  renderPlayers();
  showScreen('lobby-screen');
}

function renderPlayers() {
  const list = document.getElementById('players-list');
  list.innerHTML = '';
  currentRoom.players.forEach(p => {
    const div = document.createElement('div');
    div.className = 'player-item';
    div.innerHTML = `
      <div class="p-avatar">👤</div>
      <div class="p-name">${p.name}</div>
      ${p.isHost ? '<span class="p-host">میزبان</span>' : ''}
    `;
    list.appendChild(div);
  });
  document.getElementById('player-count').textContent = `${currentRoom.players.length} / ۱۰`;
  document.getElementById('btn-start-game').disabled = currentRoom.players.length < 4;
}

// ==================== راه‌اندازی ====================
function initApp() {
  // خروج از صفحه لودینگ و رفتن به منوی اصلی
  setTimeout(() => {
    const loading = document.getElementById('loading-screen');
    if (loading) loading.classList.remove('active');
    showScreen('main-menu');
    updateUIStats();
    initCanvas();
  }, 1200);

  // منوی اصلی
  document.getElementById('btn-solo').addEventListener('click', startSolo);
  document.getElementById('btn-online').addEventListener('click', () => showScreen('online-menu'));
  document.getElementById('btn-profile').addEventListener('click', () => showScreen('profile-screen'));
  document.getElementById('btn-reports').addEventListener('click', () => {
    if (player.xp < 50) {
      showModal('دسترسی ندارید', 'برای مشاهده گزارش‌ها باید حداقل ۵۰ XP داشته باشید.');
    } else {
      showScreen('reports-screen');
    }
  });

  // برگشت‌ها
  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.back || 'main-menu';
      showScreen(target);
    });
  });

  document.getElementById('leave-room-btn').addEventListener('click', () => {
    currentRoom = null;
    showScreen('main-menu');
  });

  // آنلاین
  document.getElementById('btn-create-room').addEventListener('click', createRoom);
  document.getElementById('btn-join-room').addEventListener('click', joinRoom);

  // ابزار نقاشی
  document.querySelectorAll('.tool-btn[data-color]').forEach(btn => {
    btn.addEventListener('click', () => {
      setColor(btn.dataset.color, btn);
    });
  });

  document.getElementById('btn-eraser').addEventListener('click', () => {
    isEraser = true;
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('btn-eraser').classList.add('active');
  });

  document.getElementById('btn-clear').addEventListener('click', clearCanvas);

  // راند بعدی
  document.getElementById('btn-next-round').addEventListener('click', () => {
    showScreen('main-menu');
  });

  // انتخاب رنگ پیش‌فرض
  const blackBtn = document.querySelector('.tool-btn[data-color="#000000"]');
  if (blackBtn) blackBtn.classList.add('active');
}

// اجرای برنامه (هم برای حالتی که DOM هنوز لود نشده و هم وقتی که قبلاً لود شده)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
