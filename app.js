// ════════════════════════════════════════════════
//  CONFIGURATION — Edit these lines only
// ════════════════════════════════════════════════
const BACKEND_URL = "http://localhost:4000/api"; // Change to Render URL when deployed
let GEMINI_KEY = localStorage.getItem('gkey') || '';

// ════════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════════
let currentUser = null;
let chatHistory = [];
let userXP = 0;
let sessionSecs = 0;
let breakInterval = null;

// ════════════════════════════════════════════════
//  TAB SWITCHING — LOGIN PAGE
// ════════════════════════════════════════════════
function switchTab(tab) {
  // Update tab buttons
  document.getElementById('tab-signin').classList.toggle('active', tab === 'signin');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  // Show correct form
  document.getElementById('form-signin').classList.toggle('active', tab === 'signin');
  document.getElementById('form-register').classList.toggle('active', tab === 'register');
}

// ════════════════════════════════════════════════
//  STATUS MESSAGES
// ════════════════════════════════════════════════
function showStatus(id, msg, type) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = 'status-msg ' + type;
  el.style.display = 'block';
}
function hideStatus(id) {
  document.getElementById(id).style.display = 'none';
}

// ════════════════════════════════════════════════
//  BACKEND API CALL
// ════════════════════════════════════════════════
async function callBackend(endpoint, method, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('edunova_token');
  if (token) headers['Authorization'] = 'Bearer ' + token;
  try {
    const res = await fetch(BACKEND_URL + endpoint, {
      method: method || 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Cannot connect to backend. Make sure it is running.' };
  }
}

// ════════════════════════════════════════════════
//  GEMINI AI CALL (direct from frontend)
// ════════════════════════════════════════════════
async function callGemini(prompt) {
  if (!GEMINI_KEY) {
    return "⚠️ No Gemini API key found. Click the 🔑 button and paste your free key from aistudio.google.com/app/apikey";
  }
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + GEMINI_KEY,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 600, temperature: 0.7 }
        })
      }
    );
    const data = await res.json();
    if (data.error) return '⚠️ Gemini Error: ' + data.error.message;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from AI.';
  } catch (err) {
    return '⚠️ Network error: ' + err.message;
  }
}

function promptAPIKey() {
  const key = prompt('Paste your FREE Gemini API key here:\n(Get it from aistudio.google.com/app/apikey)');
  if (key && key.startsWith('AIza')) {
    GEMINI_KEY = key;
    localStorage.setItem('gkey', key);
    showToast('✅ Gemini API key saved! Real AI is now active.');
  } else if (key) {
    showToast('❌ Invalid key. Should start with AIza...');
  }
}

// ════════════════════════════════════════════════
//  SIGN IN
// ════════════════════════════════════════════════
async function handleSignIn() {
  const email = document.getElementById('si-email').value.trim();
  const pass  = document.getElementById('si-pass').value.trim();

  if (!email || !pass) {
    showStatus('si-status', '❗ Please enter email and password', 'error');
    return;
  }

  showStatus('si-status', '🔄 Signing in...', 'loading');

  // Try backend first
  const result = await callBackend('/auth/login', 'POST', { email, password: pass });

  if (result.success) {
    localStorage.setItem('edunova_token', result.token);
    localStorage.setItem('edunova_user', JSON.stringify(result.user));
    currentUser = result.user;
    hideStatus('si-status');
    enterApp(result.user);
  } else {
    // Fallback to local storage (works without backend)
    const localUsers = JSON.parse(localStorage.getItem('local_users') || '{}');
    const localUser  = localUsers[email];
    if (localUser && localUser.password === pass) {
      currentUser = localUser;
      enterApp(localUser);
    } else {
      showStatus('si-status', '❌ ' + (result.message || 'Wrong email or password'), 'error');
    }
  }
}

// ════════════════════════════════════════════════
//  REGISTER
// ════════════════════════════════════════════════
async function handleRegister() {
  const name   = document.getElementById('r-name').value.trim();
  const email  = document.getElementById('r-email').value.trim();
  const pass   = document.getElementById('r-pass').value.trim();
  const stream = document.getElementById('r-stream').value;

  if (!name || !email || !pass) {
    showStatus('r-status', '❗ Please fill all fields', 'error');
    return;
  }
  if (pass.length < 6) {
    showStatus('r-status', '❗ Password must be at least 6 characters', 'error');
    return;
  }

  showStatus('r-status', '🔄 Creating your account...', 'loading');

  // Try backend first
  const result = await callBackend('/auth/register', 'POST', { name, email, password: pass, stream });

  if (result.success) {
    localStorage.setItem('edunova_token', result.token);
    localStorage.setItem('edunova_user', JSON.stringify(result.user));
    currentUser = result.user;
    hideStatus('r-status');
    enterApp(result.user);
  } else {
    // Fallback: save locally (works even without backend!)
    const localUsers = JSON.parse(localStorage.getItem('local_users') || '{}');
    if (localUsers[email]) {
      showStatus('r-status', '❌ Email already registered. Please sign in.', 'error');
      return;
    }
    const newUser = { name, email, password: pass, stream, xp: 0, level: 1, streak: 1 };
    localUsers[email] = newUser;
    localStorage.setItem('local_users', JSON.stringify(localUsers));
    currentUser = newUser;
    hideStatus('r-status');
    showToast('✅ Account created (local mode)!');
    enterApp(newUser);
  }
}

// ════════════════════════════════════════════════
//  ENTER APP AFTER LOGIN
// ════════════════════════════════════════════════
function enterApp(user) {
  document.getElementById('loginPage').style.display  = 'none';
  document.getElementById('appPage').classList.add('active');
  document.getElementById('appPage').style.display   = 'flex';

  userXP = user.xp || 0;
  updateXPUI();

  const h   = new Date().getHours();
  const tod = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  document.getElementById('heroGreeting').textContent = 'Good ' + tod + ', ' + user.name + '! 🌟';
  document.getElementById('streakTxt').textContent    = (user.streak || 1) + '-day streak';
  document.getElementById('streakNum').textContent    = (user.streak || 1) + '🔥';

  showToast('👋 Welcome, ' + user.name + '! Let\'s learn! 🚀');
  startSessionTimer();
}

// ════════════════════════════════════════════════
//  LOGOUT
// ════════════════════════════════════════════════
function handleLogout() {
  if (!confirm('Sign out of EduNova?')) return;
  localStorage.removeItem('edunova_token');
  localStorage.removeItem('edunova_user');
  currentUser = null;
  chatHistory = [];
  document.getElementById('appPage').classList.remove('active');
  document.getElementById('appPage').style.display   = 'none';
  document.getElementById('loginPage').style.display = 'flex';
  showToast('👋 Signed out. See you soon!');
}

// ════════════════════════════════════════════════
//  NAV
// ════════════════════════════════════════════════
function showSec(sec) {
  document.querySelectorAll('main > section').forEach(s => s.style.display = 'none');
  document.getElementById('sec-' + sec).style.display = 'block';
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const idx = ['dashboard','tutor','videonotes','doubt','courses','progress','features'].indexOf(sec);
  if (idx >= 0) document.querySelectorAll('.nav-btn')[idx].classList.add('active');
  window.scrollTo(0, 0);
}

// ════════════════════════════════════════════════
//  XP SYSTEM
// ════════════════════════════════════════════════
function addXP(amt) {
  userXP += amt;
  if (currentUser) {
    currentUser.xp = userXP;
    const stored = JSON.parse(localStorage.getItem('local_users') || '{}');
    if (stored[currentUser.email]) { stored[currentUser.email].xp = userXP; localStorage.setItem('local_users', JSON.stringify(stored)); }
  }
  updateXPUI();
  showToast('+' + amt + ' XP earned! ⚡');
}

function updateXPUI() {
  const level = Math.floor(userXP / 500) + 1;
  const pct   = ((userXP % 500) / 500) * 100;
  document.getElementById('xpBadge').textContent   = '⚡ ' + userXP + ' XP';
  document.getElementById('xpNum').textContent     = userXP;
  document.getElementById('xpDisplay').textContent = userXP;
  document.getElementById('levelNum').textContent  = level;
  document.getElementById('xpBar').style.width     = pct + '%';
}

// ════════════════════════════════════════════════
//  SESSION TIMER
// ════════════════════════════════════════════════
function startSessionTimer() {
  setInterval(() => {
    sessionSecs++;
    const pct = Math.min((sessionSecs / 10800) * 100, 100);
    const bar = document.getElementById('sessionBar');
    if (bar) bar.style.width = pct + '%';
    if (sessionSecs === 45) document.getElementById('healthModal').classList.add('show');
  }, 1000);
}
function dismissHealth() {
  document.getElementById('healthModal').classList.remove('show');
  clearInterval(breakInterval);
  sessionSecs = 0;
  showToast('✅ Enjoy your break! 💙');
}
let breakCD = 900;
function startBreakTimer() {
  clearInterval(breakInterval);
  breakCD = 900;
  breakInterval = setInterval(() => {
    breakCD--;
    const m = String(Math.floor(breakCD/60)).padStart(2,'0');
    const s = String(breakCD%60).padStart(2,'0');
    document.getElementById('breakTimer').textContent = m + ':' + s;
    if (breakCD <= 0) { clearInterval(breakInterval); document.getElementById('healthModal').classList.remove('show'); sessionSecs = 0; showToast("🎉 Break done! Let's go!"); }
  }, 1000);
}

// ════════════════════════════════════════════════
//  TOAST
// ════════════════════════════════════════════════
let toastTO;
function showToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toastText').textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTO);
  toastTO = setTimeout(() => t.classList.remove('show'), 3500);
}

// ════════════════════════════════════════════════
//  AI TUTOR CHAT
// ════════════════════════════════════════════════
const tutors = {
  friendly:{ name:'Prof. Nova', av:'🧑‍🏫', prompt:'You are warm and encouraging. Use emojis. Celebrate wins.' },
  strict:  { name:'Dr. Sharma', av:'📐',    prompt:'You are precise and strict. Give exact answers only.' },
  funny:   { name:'Bro Einstein',av:'😄',   prompt:'You are funny and casual. Use jokes to explain things.' },
  socratic:{ name:'Prof. Socrates',av:'🤔', prompt:'You are Socratic. NEVER give answers directly. Ask what the student thinks first.' },
  mentor:  { name:'Mentor Ravi',av:'🎯',    prompt:'You are a career mentor focused on DRDO/ISRO. Connect topics to career goals.' }
};

function changeTutor(val) {
  const t = tutors[val];
  document.getElementById('tutorAv').textContent = t.av;
  document.getElementById('tutorNm').textContent = t.name;
  document.getElementById('chatAv').textContent  = t.av;
  document.getElementById('chatNm').textContent  = t.name;
  chatHistory = [];
}

async function sendMsg() {
  const inp  = document.getElementById('chatInput');
  const text = inp.value.trim();
  if (!text) return;

  const msgs = document.getElementById('chatMsgs');
  const uMsg = document.createElement('div');
  uMsg.className = 'msg user';
  const uAvatar = document.createElement('div');
  uAvatar.className = 'mavatar';
  uAvatar.textContent = '👤';
  const uBubble = document.createElement('div');
  uBubble.className = 'mbubble';
  uBubble.textContent = text;
  uMsg.append(uAvatar, uBubble);
  msgs.appendChild(uMsg);
  inp.value = '';
  msgs.scrollTop = msgs.scrollHeight;

  const av      = document.getElementById('chatAv').textContent;
  const pVal    = document.getElementById('personalitySel').value;
  const lang    = document.getElementById('langSel').value;
  const tData   = tutors[pVal] || tutors.friendly;

  const typing = document.createElement('div');
  typing.className = 'typing-ind';
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot';
    typing.appendChild(dot);
  }
  msgs.appendChild(typing);
  msgs.scrollTop = msgs.scrollHeight;

  const history = chatHistory.slice(-8).map(({ role, text: message }) =>
    `${role === 'user' ? 'Student' : 'Tutor'}: ${message}`
  );
  const prompt = [
    tData.prompt,
    `Respond in ${lang}.`,
    'Keep the explanation helpful and focused.',
    ...history,
    `Student: ${text}`,
    'Tutor:'
  ].join('\n');

  const response = await callGemini(prompt);
  typing.remove();

  const aiMsg = document.createElement('div');
  aiMsg.className = 'msg ai';
  const aiAvatar = document.createElement('div');
  aiAvatar.className = 'mavatar';
  aiAvatar.textContent = av;
  const aiBubble = document.createElement('div');
  aiBubble.className = 'mbubble';
  aiBubble.textContent = response;
  aiMsg.append(aiAvatar, aiBubble);
  msgs.appendChild(aiMsg);
  msgs.scrollTop = msgs.scrollHeight;

  chatHistory.push({ role: 'user', text }, { role: 'assistant', text: response });
  addXP(5);
}
