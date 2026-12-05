// ════════════════════════════════════════════════
//  CONFIGURATION — Edit these lines only
// ════════════════════════════════════════════════
const DEMO_MESSAGE_LIMIT = 3;
const auth = firebase.initializeApp(firebaseConfig).auth();
const BREAK_REMINDER_MINUTES = 25;
const BREAK_SNOOZE_MINUTES = 10;
localStorage.removeItem('gkey');
localStorage.removeItem('local_users');
localStorage.removeItem('edunova_token');
localStorage.removeItem('edunova_user');

// ════════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════════
let currentUser = null;
let demoMode = false;
let demoMessageCount = 0;
let chatHistory = [];
let userXP = 0;
let sessionSecs = 0;
let nextBreakReminderSecs = BREAK_REMINDER_MINUTES * 60;
let sessionTimer = null;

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
//  SERVER-SIDE AI TUTOR CALL
// ════════════════════════════════════════════════
async function callTutor(message, history, systemInstruction) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    const body = { message, history, systemInstruction };
    if (demoMode) {
      body.demo = true;
    } else {
      const user = auth.currentUser;
      if (!user) {
        return { reply: 'Please sign in again to continue chatting.', error: true };
      }
      headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        reply: data.error || 'The tutor is unavailable right now. Please try again later.',
        error: true
      };
    }
    if (typeof data.reply !== 'string' || !data.reply.trim()) {
      return {
        reply: 'The tutor could not create a reply. Please try again later.',
        error: true
      };
    }
    return { reply: data.reply, error: false };
  } catch {
    return {
      reply: 'Sorry, I could not reach the tutor service. Please try again later.',
      error: true
    };
  }
}

function friendlyAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'Email or password is incorrect. Check your details and try again.',
    'auth/user-not-found': 'No account was found for that email. You can create one instead.',
    'auth/wrong-password': 'That password is incorrect. Try again or reset your password.',
    'auth/weak-password': 'Choose a stronger password with at least 6 characters.',
    'auth/network-request-failed': 'Network connection failed. Check your connection and try again.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Allow popups and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.',
    'auth/unauthorized-domain': 'This site is not authorized for Firebase sign-in yet. Add its domain in Firebase Authentication settings.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase Authentication settings.',
    'auth/too-many-requests': 'Too many attempts. Wait a little while, then try again.'
  };
  return messages[error.code] || 'We could not complete sign-in. Please check your details and try again.';
}

// ════════════════════════════════════════════════
//  SIGN IN
// ════════════════════════════════════════════════
async function handleSignIn() {
  const email = document.getElementById('si-email').value.trim();
  const pass  = document.getElementById('si-pass').value;

  if (!email || !pass) {
    showStatus('si-status', '❗ Please enter email and password', 'error');
    return;
  }

  showStatus('si-status', '🔄 Signing in...', 'loading');
  try {
    await auth.signInWithEmailAndPassword(email, pass);
    hideStatus('si-status');
  } catch (error) {
    showStatus('si-status', friendlyAuthError(error), 'error');
  }
}

// ════════════════════════════════════════════════
//  REGISTER
// ════════════════════════════════════════════════
async function handleRegister() {
  const name   = document.getElementById('r-name').value.trim();
  const email  = document.getElementById('r-email').value.trim();
  const pass   = document.getElementById('r-pass').value;

  if (!name || !email || !pass) {
    showStatus('r-status', '❗ Please fill all fields', 'error');
    return;
  }
  if (pass.length < 6) {
    showStatus('r-status', '❗ Password must be at least 6 characters', 'error');
    return;
  }

  showStatus('r-status', '🔄 Creating your account...', 'loading');
  try {
    const credential = await auth.createUserWithEmailAndPassword(email, pass);
    if (name) await credential.user.updateProfile({ displayName: name });
    hideStatus('r-status');
  } catch (error) {
    showStatus('r-status', friendlyAuthError(error), 'error');
  }
}

async function handleForgotPassword() {
  const email = document.getElementById('si-email').value.trim();
  if (!email) {
    showStatus('si-status', 'Enter your email address first, then choose Forgot password.', 'error');
    return;
  }
  showStatus('si-status', 'Sending password reset email…', 'loading');
  try {
    await auth.sendPasswordResetEmail(email);
    showStatus('si-status', 'If an account exists for that email, a password reset link is on its way.', 'success');
  } catch (error) {
    showStatus('si-status', friendlyAuthError(error), 'error');
  }
}

async function handleGoogleSignIn() {
  try {
    await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
  } catch (error) {
    const message = friendlyAuthError(error);
    showStatus('si-status', message, 'error');
    showStatus('r-status', message, 'error');
  }
}

function enterDemoPreview() {
  demoMode = true;
  demoMessageCount = 0;
  chatHistory = [];
  currentUser = { displayName: 'Demo Student', email: 'Demo account', xp: 0, streak: 1 };
  enterApp(currentUser);
}

// ════════════════════════════════════════════════
//  ENTER APP AFTER LOGIN
// ════════════════════════════════════════════════
function enterApp(user) {
  document.getElementById('authLoading').style.display = 'none';
  document.getElementById('userIdentity').textContent =
    demoMode ? 'Demo preview' : (user.displayName || user.email || 'Student');
  document.getElementById('loginPage').style.display  = 'none';
  document.getElementById('appPage').classList.add('active');
  document.getElementById('appPage').style.display   = 'flex';

  userXP = user.xp || 0;
  updateXPUI();

  const h   = new Date().getHours();
  const tod = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  const name = user.displayName || user.name || user.email || 'Student';
  document.getElementById('heroGreeting').textContent = 'Good ' + tod + ', ' + name + '! 🌟';
  document.getElementById('streakTxt').textContent    = (user.streak || 1) + '-day streak';
  document.getElementById('streakNum').textContent    = (user.streak || 1) + '🔥';

  showToast('👋 Welcome, ' + name + '! Let\'s learn! 🚀');
  startSessionTimer();
}

// ════════════════════════════════════════════════
//  LOGOUT
// ════════════════════════════════════════════════
function handleLogout() {
  if (demoMode) {
    demoMode = false;
    currentUser = null;
    chatHistory = [];
    showLoginScreen();
    return;
  }
  auth.signOut().catch(error => showToast(friendlyAuthError(error)));
}

function showLoginScreen() {
  clearInterval(sessionTimer);
  sessionTimer = null;
  sessionSecs = 0;
  nextBreakReminderSecs = BREAK_REMINDER_MINUTES * 60;
  document.getElementById('authLoading').style.display = 'none';
  document.getElementById('loginPage').classList.add('active');
  document.getElementById('loginPage').style.display = 'flex';
  document.getElementById('appPage').classList.remove('active');
  document.getElementById('appPage').style.display = 'none';
  document.getElementById('userIdentity').textContent = '';
  currentUser = null;
  chatHistory = [];
}

auth.onAuthStateChanged(user => {
  if (user) {
    demoMode = false;
    demoMessageCount = 0;
    currentUser = user;
    enterApp(user);
  } else if (!demoMode) {
    showLoginScreen();
  }
});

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
  if (sessionTimer) return;
  sessionTimer = setInterval(() => {
    const healthModal = document.getElementById('healthModal');
    if (document.hidden || healthModal.classList.contains('show')) return;

    sessionSecs++;
    const pct = Math.min((sessionSecs / 10800) * 100, 100);
    const bar = document.getElementById('sessionBar');
    if (bar) bar.style.width = pct + '%';
    if (sessionSecs >= nextBreakReminderSecs) healthModal.classList.add('show');
  }, 1000);
}
function closeHealthReminder(delayMinutes, message) {
  document.getElementById('healthModal').classList.remove('show');
  nextBreakReminderSecs = sessionSecs + delayMinutes * 60;
  showToast(message);
}
function snoozeHealth() {
  closeHealthReminder(BREAK_SNOOZE_MINUTES, '⏰ Break reminder snoozed for 10 minutes.');
}
function dismissHealth() {
  closeHealthReminder(BREAK_REMINDER_MINUTES, '✅ Reminder dismissed. Take care!');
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
  if (demoMode && demoMessageCount >= DEMO_MESSAGE_LIMIT) {
    const limitMsg = document.createElement('div');
    limitMsg.className = 'msg ai';
    const limitBubble = document.createElement('div');
    limitBubble.className = 'mbubble';
    limitBubble.textContent = 'Demo limit reached. Sign in or create an account to keep chatting.';
    limitMsg.appendChild(limitBubble);
    msgs.appendChild(limitMsg);
    inp.value = '';
    msgs.scrollTop = msgs.scrollHeight;
    return;
  }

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

  const systemInstruction = [
    tData.prompt,
    `Respond in ${lang}.`,
    'Keep the explanation helpful and focused.',
  ].join('\n');

  if (demoMode) demoMessageCount++;
  const { reply: response, error } = await callTutor(
    text,
    chatHistory.slice(-8),
    systemInstruction
  );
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

  if (!error) {
    chatHistory.push({ role: 'user', text }, { role: 'assistant', text: response });
    addXP(5);
  }
}
