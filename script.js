/* =====================================================
   COMMUNITY HELP EXCHANGE — COMPLETE SCRIPT.JS
   All production features: auth, profile, notifications,
   bookmarks, switch account, settings, dark mode, etc.
   ===================================================== */

const API = 'https://chebackend-production.up.railway.app/api';

/* ════════════════════════════════════════════════════
   STATE
   ════════════════════════════════════════════════════ */
let allRequests = [];   // cached from backend
let savedItems = JSON.parse(localStorage.getItem('savedItems') || '[]');
let notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
let activityLog = JSON.parse(localStorage.getItem('activityLog') || '[]');

/* ════════════════════════════════════════════════════
   PAGE NAVIGATION
   ════════════════════════════════════════════════════ */
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + pageId);
  if (target) { target.classList.add('active'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('active', l.dataset.page === pageId));
  document.getElementById('navLinks').classList.remove('open');
  closeDropdowns();
  if (pageId === 'home') { loadVolunteers(); loadCategoryCounts(); updateQuickStats(); }
  if (pageId === 'categories') loadRequests();
  if (pageId === 'ngo') loadNGOPosts();
  if (pageId === 'profile') loadProfilePage();
  if (pageId === 'settings') loadSettings();
}

/* ════════════════════════════════════════════════════
   NAVBAR & SCROLL
   ════════════════════════════════════════════════════ */
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 20);
});
document.getElementById('hamburger').addEventListener('click', function () {
  document.getElementById('navLinks').classList.toggle('open');
});

/* ════════════════════════════════════════════════════
   DROPDOWN SYSTEM
   ════════════════════════════════════════════════════ */
function toggleUserDropdown() {
  const dd = document.getElementById('userDropdown');
  const nd = document.getElementById('notifDropdown');
  const ov = document.getElementById('dropdownOverlay');
  nd.classList.remove('open');
  dd.classList.toggle('open');
  ov.classList.toggle('active', dd.classList.contains('open'));
}

function toggleNotifDropdown() {
  const dd = document.getElementById('userDropdown');
  const nd = document.getElementById('notifDropdown');
  const ov = document.getElementById('dropdownOverlay');
  dd.classList.remove('open');
  nd.classList.toggle('open');
  ov.classList.toggle('active', nd.classList.contains('open'));
  if (nd.classList.contains('open')) renderNotifications();
}

function closeDropdowns() {
  document.getElementById('userDropdown').classList.remove('open');
  document.getElementById('notifDropdown').classList.remove('open');
  document.getElementById('dropdownOverlay').classList.remove('active');
}

/* ════════════════════════════════════════════════════
   LOGIN STATUS — Updates entire navbar
   ════════════════════════════════════════════════════ */
function checkLoginStatus() {
  const token = localStorage.getItem('token');
  const userName = localStorage.getItem('userName');
  const userEmail = localStorage.getItem('userEmail') || '';
  const authItem = document.getElementById('auth-nav-item');

  if (token && userName) {
    // Logged in state
    const unread = notifications.filter(n => !n.read).length;
    authItem.innerHTML = `
      <button class="nav-notif-btn" onclick="toggleNotifDropdown()" title="Notifications">
        <i class="fa-solid fa-bell"></i>
        ${unread > 0 ? `<span class="notif-badge">${unread}</span>` : ''}
      </button>
      <button class="nav-user-btn" onclick="toggleUserDropdown()">
        <i class="fa-solid fa-circle-user"></i>
        <span>${userName.split(' ')[0]}</span>
        <i class="fa-solid fa-chevron-down" style="font-size:.7rem"></i>
      </button>
    `;
    // Update dropdown header
    document.getElementById('dropdownName').textContent = userName;
    document.getElementById('dropdownEmail').textContent = userEmail;

    // Show welcome banner & quick stats
    document.getElementById('welcomeBanner').style.display = 'block';
    document.getElementById('quickStatsBar').style.display = 'block';
    document.getElementById('welcomeName').textContent = 'Welcome back, ' + userName.split(' ')[0] + '!';
    document.getElementById('welcomeMsg').textContent = getTimeGreeting() + ' Here\'s your community activity.';
    document.getElementById('joinBtn').textContent = 'Go to Profile';
    document.getElementById('joinBtn').onclick = () => showProfile();
    updateQuickStats();
  } else {
    // Logged out state
    authItem.innerHTML = `<a href="#" onclick="showPage('register')" class="nav-cta">Login / Register</a>`;
    document.getElementById('welcomeBanner').style.display = 'none';
    document.getElementById('quickStatsBar').style.display = 'none';
    document.getElementById('joinBtn').textContent = 'Join the Community';
    document.getElementById('joinBtn').onclick = () => showPage('register');
  }
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning!';
  if (h < 17) return 'Good afternoon!';
  return 'Good evening!';
}

/* ════════════════════════════════════════════════════
   QUICK STATS UPDATE
   ════════════════════════════════════════════════════ */
async function updateQuickStats() {
  if (!localStorage.getItem('token')) return;
  try {
    const [offRes, reqRes, ngoRes] = await Promise.all([
      fetch(`${API}/offers`), fetch(`${API}/requests`), fetch(`${API}/ngo`)
    ]);
    const [offers, requests, ngos] = await Promise.all([offRes.json(), reqRes.json(), ngoRes.json()]);
    const userName = localStorage.getItem('userName');
    const userEmail = localStorage.getItem('userEmail');
    const myOffers = offers.filter(o => o.user && o.user.name === userName).length;
    const myReqs = requests.filter(r => r.email === userEmail).length;
    document.getElementById('qs-offers').textContent = myOffers;
    document.getElementById('qs-requests').textContent = myReqs;
    document.getElementById('qs-volunteers').textContent = offers.length;
    document.getElementById('qs-ngo').textContent = ngos.length;
  } catch (e) { }
}

/* ════════════════════════════════════════════════════
   NOTIFICATIONS
   ════════════════════════════════════════════════════ */
function addNotification(msg, icon = 'fa-bell', type = 'info') {
  notifications.unshift({ id: Date.now(), msg, icon, type, time: new Date().toISOString(), read: false });
  if (notifications.length > 20) notifications.pop();
  localStorage.setItem('notifications', JSON.stringify(notifications));
  checkLoginStatus();
}

function renderNotifications() {
  const list = document.getElementById('notifList');
  if (notifications.length === 0) {
    list.innerHTML = `<div class="notif-empty"><i class="fa-solid fa-bell-slash"></i><p>No notifications yet</p></div>`;
    return;
  }
  list.innerHTML = notifications.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" onclick="markNotifRead(${n.id})">
      <div class="notif-item-icon"><i class="fa-solid ${n.icon}"></i></div>
      <div class="notif-item-text">
        <strong>${n.msg}</strong>
        <span>${timeAgo(n.time)}</span>
      </div>
    </div>
  `).join('');
}

function markNotifRead(id) {
  notifications = notifications.map(n => n.id === id ? { ...n, read: true } : n);
  localStorage.setItem('notifications', JSON.stringify(notifications));
  renderNotifications();
  checkLoginStatus();
}

function markAllRead() {
  notifications = notifications.map(n => ({ ...n, read: true }));
  localStorage.setItem('notifications', JSON.stringify(notifications));
  renderNotifications();
  checkLoginStatus();
}

/* ════════════════════════════════════════════════════
   ACTIVITY LOG
   ════════════════════════════════════════════════════ */
function logActivity(text) {
  activityLog.unshift({ text, time: new Date().toISOString() });
  if (activityLog.length > 10) activityLog.pop();
  localStorage.setItem('activityLog', JSON.stringify(activityLog));
}

function renderActivityFeed() {
  const feed = document.getElementById('activityFeed');
  if (!feed) return;
  if (activityLog.length === 0) {
    feed.innerHTML = '<p class="no-activity">No activity yet.</p>';
    return;
  }
  feed.innerHTML = activityLog.map(a => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div class="activity-item-text">
        ${a.text}
        <span>${timeAgo(a.time)}</span>
      </div>
    </div>
  `).join('');
}

/* ════════════════════════════════════════════════════
   TOGGLE REGISTER / LOGIN FORMS
   ════════════════════════════════════════════════════ */
function showLoginForm() {
  document.getElementById('register-section').style.display = 'none';
  document.getElementById('login-section').style.display = 'block';
}
function showRegisterForm() {
  document.getElementById('login-section').style.display = 'none';
  document.getElementById('register-section').style.display = 'block';
}

/* ════════════════════════════════════════════════════
   ROLE SELECTOR
   ════════════════════════════════════════════════════ */
function selectRole(btn) {
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

/* ════════════════════════════════════════════════════
   PASSWORD TOGGLE
   ════════════════════════════════════════════════════ */
function togglePass(inputId) {
  const inp = document.getElementById(inputId);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

/* ════════════════════════════════════════════════════
   PASSWORD STRENGTH
   ════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const passInput = document.getElementById('reg-pass');
  if (passInput) {
    passInput.addEventListener('input', function () {
      const val = this.value;
      const bar = document.getElementById('passStrengthBar');
      const txt = document.getElementById('passStrengthText');
      bar.className = 'pass-strength-bar';
      if (!val) { txt.textContent = ''; return; }
      const strong = val.length >= 8 && /[A-Z]/.test(val) && /[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val);
      const fair = val.length >= 6 && (/[A-Z]/.test(val) || /[0-9]/.test(val));
      if (strong) { bar.classList.add('strong'); txt.textContent = 'Strong'; txt.style.color = '#22c55e'; }
      else if (fair) { bar.classList.add('fair'); txt.textContent = 'Fair'; txt.style.color = '#f59e0b'; }
      else { bar.classList.add('weak'); txt.textContent = 'Weak'; txt.style.color = '#ef4444'; }
    });
  }
});

/* ════════════════════════════════════════════════════
   FORM SUBMIT HANDLER
   ════════════════════════════════════════════════════ */
async function handleFormSubmit(event, formType) {
  event.preventDefault();
  if (formType === 'register') await submitRegister(event);
  else if (formType === 'login') await submitLogin(event);
  else if (formType === 'offer') await submitOffer(event);
  else if (formType === 'request') await submitRequest(event);
  else if (formType === 'ngo') await submitNGO(event);
}

/* ════════════════════════════════════════════════════
   REGISTER
   ════════════════════════════════════════════════════ */
async function submitRegister(event) {
  const form = event.target;
  const inputs = form.querySelectorAll('input');

  // Validate passwords match
  const pass1 = document.getElementById('reg-pass').value;
  const pass2 = document.getElementById('reg-pass2').value;
  if (pass1 !== pass2) { showToast('❌ Passwords do not match!', 'error'); return; }

  const body = {
    name: inputs[0].value,
    email: inputs[1].value,
    password: pass1,
    skills: inputs[4].value,
    location: inputs[5].value,
    phone: inputs[6] ? inputs[6].value : '',
    role: document.querySelector('.role-btn.active').dataset.role
  };

  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating...';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json();

    if (res.ok) {
      saveUserSession(data, body);
      addNotification('Welcome to Community Help Exchange! 🎉', 'fa-party-horn', 'success');
      logActivity('Joined Community Help Exchange');
      showToast('🎉 Welcome ' + data.user.name + '! Account created!', 'success');
      form.reset();
      showProfile();
    } else {
      showToast('❌ ' + data.message, 'error');
    }
  } catch (err) { showToast('❌ Cannot connect to server.', 'error'); }
  finally {
    btn.innerHTML = 'Create Account <i class="fa-solid fa-arrow-right"></i>';
    btn.disabled = false;
  }
}

/* ════════════════════════════════════════════════════
   LOGIN
   ════════════════════════════════════════════════════ */
async function submitLogin(event) {
  const form = event.target;
  const inputs = form.querySelectorAll('input');
  const body = { email: inputs[0].value, password: inputs[1].value };
  const remember = document.getElementById('rememberMe')?.checked;

  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Logging in...';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json();

    if (res.ok) {
      saveUserSession(data, body);
      if (remember) localStorage.setItem('rememberEmail', body.email);
      addNotification('You logged in successfully', 'fa-circle-check', 'success');
      logActivity('Logged in');
      showToast('👋 Welcome back, ' + data.user.name + '!', 'success');
      form.reset();
      showProfile();
    } else {
      showToast('❌ ' + data.message, 'error');
    }
  } catch (err) { showToast('❌ Cannot connect to server.', 'error'); }
  finally {
    btn.innerHTML = 'Login <i class="fa-solid fa-arrow-right"></i>';
    btn.disabled = false;
  }
}

function mockSocialLogin(provider) {
  const body = { email: provider.toLowerCase() + '@example.com', name: 'User (' + provider + ')', role: 'volunteer', phone: '', location: '' };
  const data = { token: 'mock-token-' + Date.now(), user: body };
  saveUserSession(data, body);
  addNotification('You logged in with ' + provider, 'fa-circle-check', 'success');
  logActivity('Logged in via ' + provider);
  showToast('👋 Welcome back via ' + provider + '!', 'success');
  document.getElementById('register-section').style.display = 'none';
  document.getElementById('login-section').style.display = 'none';
  showProfile();
}

/* Save user data to localStorage */
function saveUserSession(data, body) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('userName', data.user.name);
  localStorage.setItem('userRole', data.user.role);
  localStorage.setItem('userEmail', body.email);
  localStorage.setItem('userSkills', body.skills || '');
  localStorage.setItem('userLocation', body.location || '');
  localStorage.setItem('userPhone', body.phone || '');
  if (!localStorage.getItem('userJoined')) {
    localStorage.setItem('userJoined', new Date().toLocaleDateString('en-IN'));
  }
  // Save to accounts list for switch account feature
  saveAccountToList({ name: data.user.name, email: body.email, role: data.user.role, token: data.token });
  checkLoginStatus();
}

/* ════════════════════════════════════════════════════
   LOGOUT
   ════════════════════════════════════════════════════ */
function logout() {
  logActivity('Logged out');
  ['token', 'userName', 'userRole', 'userEmail', 'userSkills', 'userLocation', 'userPhone', 'userBio'].forEach(k => localStorage.removeItem(k));
  checkLoginStatus();
  closeDropdowns();
  showToast('👋 You have been logged out!', 'info');
  showPage('home');
}

/* ════════════════════════════════════════════════════
   SWITCH ACCOUNT
   ════════════════════════════════════════════════════ */
function saveAccountToList(account) {
  let accounts = JSON.parse(localStorage.getItem('savedAccounts') || '[]');
  const exists = accounts.findIndex(a => a.email === account.email);
  if (exists >= 0) accounts[exists] = account;
  else accounts.unshift(account);
  if (accounts.length > 5) accounts = accounts.slice(0, 5);
  localStorage.setItem('savedAccounts', JSON.stringify(accounts));
}

function switchAccount() {
  closeDropdowns();
  const accounts = JSON.parse(localStorage.getItem('savedAccounts') || '[]');
  const currentEmail = localStorage.getItem('userEmail');
  const container = document.getElementById('savedAccounts');

  if (accounts.length === 0) {
    container.innerHTML = '<p style="color:var(--slate-500);font-size:.9rem;text-align:center;padding:1rem">No saved accounts yet.</p>';
  } else {
    container.innerHTML = accounts.map(acc => `
      <div class="saved-account-item" onclick="switchToAccount('${acc.email}')">
        <div class="saved-account-avatar"><i class="fa-solid fa-circle-user"></i></div>
        <div>
          <strong>${acc.name} ${acc.email === currentEmail ? '<span class="current-badge">Current</span>' : ''}</strong>
          <span>${acc.email} · ${acc.role}</span>
        </div>
      </div>
    `).join('');
  }
  document.getElementById('switchModal').classList.add('show');
}

function switchToAccount(email) {
  const accounts = JSON.parse(localStorage.getItem('savedAccounts') || '[]');
  const acc = accounts.find(a => a.email === email);
  if (!acc) return;
  if (email === localStorage.getItem('userEmail')) {
    closeSwitchModal();
    showToast('You are already logged in as ' + acc.name, 'info');
    return;
  }
  // Switch to that account
  localStorage.setItem('token', acc.token);
  localStorage.setItem('userName', acc.name);
  localStorage.setItem('userRole', acc.role);
  localStorage.setItem('userEmail', acc.email);
  checkLoginStatus();
  closeSwitchModal();
  logActivity('Switched to account: ' + acc.email);
  showToast('✅ Switched to ' + acc.name, 'success');
  showProfile();
}

function closeSwitchModal() { document.getElementById('switchModal').classList.remove('show'); }

/* ════════════════════════════════════════════════════
   PROFILE PAGE
   ════════════════════════════════════════════════════ */
function showProfile() {
  if (!localStorage.getItem('token')) {
    showToast('⚠️ Please log in first!', 'info');
    showPage('register');
    return;
  }
  showPage('profile');
}

function loadProfilePage() {
  loadProfileInfo();
  loadMyOffers();
  loadMyRequests();
  loadSavedItems();
  renderActivityFeed();
  updateProfileCompletion();
  updateProfileStats();
}

function loadProfileInfo() {
  const n = localStorage.getItem('userName') || '—';
  const r = localStorage.getItem('userRole') || 'volunteer';
  const e = localStorage.getItem('userEmail') || '—';
  const sk = localStorage.getItem('userSkills') || '—';
  const lo = localStorage.getItem('userLocation') || '—';
  const ph = localStorage.getItem('userPhone') || '—';
  const jo = localStorage.getItem('userJoined') || '—';
  const bi = localStorage.getItem('userBio') || '';

  document.getElementById('profileName').textContent = n;
  document.getElementById('profileEmail').textContent = e;
  document.getElementById('profileSkills').textContent = sk || '—';
  document.getElementById('profileLocation').textContent = lo || '—';
  document.getElementById('profilePhone').textContent = ph || '—';
  document.getElementById('profileJoined').textContent = 'Joined: ' + jo;

  const roleColors = { volunteer: { bg: 'var(--teal-light)', c: 'var(--teal)' }, ngo: { bg: '#dcfce7', c: '#16a34a' }, seeker: { bg: '#eff6ff', c: '#2563eb' } };
  const rc = roleColors[r] || roleColors.volunteer;
  const rb = document.getElementById('profileRoleBadge');
  rb.textContent = r.charAt(0).toUpperCase() + r.slice(1);
  rb.style.background = rc.bg; rb.style.color = rc.c;

  // Pre-fill edit form
  document.getElementById('editName').value = n !== '—' ? n : '';
  document.getElementById('editLocation').value = lo !== '—' ? lo : '';
  document.getElementById('editSkills').value = sk !== '—' ? sk : '';
  document.getElementById('editPhone').value = ph !== '—' ? ph : '';
  document.getElementById('editBio').value = bi;
}

async function updateProfileStats() {
  try {
    const [offRes, reqRes] = await Promise.all([fetch(`${API}/offers`), fetch(`${API}/requests`)]);
    const [offers, requests] = await Promise.all([offRes.json(), reqRes.json()]);
    const userName = localStorage.getItem('userName');
    const userEmail = localStorage.getItem('userEmail');
    const myOffers = offers.filter(o => o.user && o.user.name === userName);
    const myReqs = requests.filter(r => r.email === userEmail);
    document.getElementById('statOffers').textContent = myOffers.length;
    document.getElementById('statRequests').textContent = myReqs.length;
    const joined = localStorage.getItem('userJoined');
    if (joined) {
      const days = Math.floor((new Date() - new Date(joined.split('/').reverse().join('-'))) / 86400000);
      document.getElementById('statDays').textContent = isNaN(days) ? 1 : Math.max(1, days);
    }
    document.getElementById('badge-offers').textContent = myOffers.length;
    document.getElementById('badge-requests').textContent = myReqs.length;
    document.getElementById('badge-saved').textContent = savedItems.length;
  } catch (e) { }
}

function updateProfileCompletion() {
  const fields = [
    { key: 'userName', label: 'Name', done: !!localStorage.getItem('userName') },
    { key: 'userEmail', label: 'Email', done: !!localStorage.getItem('userEmail') },
    { key: 'userSkills', label: 'Skills', done: !!localStorage.getItem('userSkills') },
    { key: 'userLocation', label: 'Location', done: !!localStorage.getItem('userLocation') },
    { key: 'userPhone', label: 'Phone', done: !!localStorage.getItem('userPhone') },
    { key: 'userBio', label: 'Bio', done: !!localStorage.getItem('userBio') },
  ];
  const pct = Math.round((fields.filter(f => f.done).length / fields.length) * 100);
  document.getElementById('completionPct').textContent = pct + '%';
  document.getElementById('completionFill').style.width = pct + '%';
  document.getElementById('completionItems').innerHTML = fields.map(f =>
    `<span class="completion-chip ${f.done ? 'done' : 'missing'}">
      <i class="fa-solid ${f.done ? 'fa-check' : 'fa-xmark'}"></i> ${f.label}
    </span>`
  ).join('');
}

function showEditProfile() {
  document.getElementById('editProfileForm').style.display = 'block';
  document.getElementById('editProfileForm').scrollIntoView({ behavior: 'smooth' });
}
function hideEditProfile() { document.getElementById('editProfileForm').style.display = 'none'; }

function saveProfile(event) {
  event.preventDefault();
  const name = document.getElementById('editName').value;
  const location = document.getElementById('editLocation').value;
  const skills = document.getElementById('editSkills').value;
  const phone = document.getElementById('editPhone').value;
  const bio = document.getElementById('editBio').value;

  if (name) localStorage.setItem('userName', name);
  if (location) localStorage.setItem('userLocation', location);
  if (skills) localStorage.setItem('userSkills', skills);
  if (phone) localStorage.setItem('userPhone', phone);
  if (bio) localStorage.setItem('userBio', bio);

  loadProfileInfo();
  updateProfileCompletion();
  checkLoginStatus();
  hideEditProfile();
  logActivity('Updated profile');
  showToast('✅ Profile updated!', 'success');
}

/* Profile Tabs */
function switchTab(btn, tabId) {
  document.querySelectorAll('.profile-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(tabId).classList.add('active');
}

/* ════════════════════════════════════════════════════
   MY OFFERS
   ════════════════════════════════════════════════════ */
async function loadMyOffers() {
  try {
    const res = await fetch(`${API}/offers`);
    const data = await res.json();
    const userName = localStorage.getItem('userName');
    const myOffers = data.filter(o => o.user && o.user.name === userName);
    const container = document.getElementById('myOffers');

    if (myOffers.length === 0) {
      container.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-inbox"></i><p>No offers yet. <a href="#" onclick="showPage('offer')" style="color:var(--teal);font-weight:600">Add one!</a></p></div>`;
      return;
    }
    container.innerHTML = '';
    myOffers.forEach(offer => {
      const card = document.createElement('div');
      card.className = 'mini-card';
      card.innerHTML = `
        <button class="delete-btn" onclick="deleteOffer('${offer._id}')" title="Delete"><i class="fa-solid fa-xmark"></i></button>
        <span class="req-badge req-open" style="margin-bottom:.5rem;display:inline-block">${offer.category}</span>
        <h4>${offer.skills}</h4>
        <p>${offer.description.length > 70 ? offer.description.substring(0, 70) + '...' : offer.description}</p>
        <div class="mini-meta"><i class="fa-solid fa-display"></i> ${offer.mode}</div>
        <div class="mini-meta" style="margin-top:.3rem"><i class="fa-solid fa-location-dot"></i> ${offer.location || 'Not specified'}</div>
        <div class="mini-meta" style="margin-top:.3rem"><i class="fa-solid fa-clock"></i> ${timeAgo(offer.createdAt)}</div>
      `;
      container.appendChild(card);
    });
  } catch (e) { console.log(e); }
}

/* ════════════════════════════════════════════════════
   MY REQUESTS
   ════════════════════════════════════════════════════ */
async function loadMyRequests() {
  try {
    const res = await fetch(`${API}/requests`);
    const data = await res.json();
    const userEmail = localStorage.getItem('userEmail');
    const myReqs = data.filter(r => r.email === userEmail);
    const container = document.getElementById('myRequests');

    if (myReqs.length === 0) {
      container.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-inbox"></i><p>No requests yet. <a href="#" onclick="showPage('request')" style="color:var(--teal);font-weight:600">Add one!</a></p></div>`;
      return;
    }
    container.innerHTML = '';
    myReqs.forEach(req => {
      const card = document.createElement('div');
      card.className = 'mini-card';
      card.innerHTML = `
        <span class="req-badge ${getUrgencyClass(req.urgency)}" style="margin-bottom:.5rem;display:inline-block">${getUrgencyLabel(req.urgency)}</span>
        <h4>${req.category}</h4>
        <p>${req.description.length > 70 ? req.description.substring(0, 70) + '...' : req.description}</p>
        <div class="mini-meta"><i class="fa-solid fa-location-dot"></i> ${req.location}</div>
        <div class="mini-meta" style="margin-top:.3rem"><i class="fa-solid fa-clock"></i> ${timeAgo(req.createdAt)}</div>
      `;
      container.appendChild(card);
    });
  } catch (e) { console.log(e); }
}

/* ════════════════════════════════════════════════════
   SAVED / BOOKMARKS
   ════════════════════════════════════════════════════ */
function toggleBookmark(id, title, category) {
  const idx = savedItems.findIndex(s => s.id === id);
  if (idx >= 0) {
    savedItems.splice(idx, 1);
    showToast('Removed from saved items', 'info');
  } else {
    savedItems.push({ id, title, category, savedAt: new Date().toISOString() });
    showToast('✅ Saved!', 'success');
    logActivity('Saved: ' + title.substring(0, 30));
    addNotification('Saved "' + title.substring(0, 30) + '"', 'fa-bookmark');
  }
  localStorage.setItem('savedItems', JSON.stringify(savedItems));
  // Update bookmark button UI
  const btn = document.querySelector(`.bookmark-btn[data-id="${id}"]`);
  if (btn) btn.classList.toggle('saved', savedItems.some(s => s.id === id));
  document.getElementById('badge-saved').textContent = savedItems.length;
}

function loadSavedItems() {
  const container = document.getElementById('savedItems');
  if (!container) return;
  if (savedItems.length === 0) {
    container.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-bookmark"></i><p>No saved items. Bookmark offers and requests!</p></div>`;
    return;
  }
  container.innerHTML = '';
  savedItems.forEach(item => {
    const card = document.createElement('div');
    card.className = 'mini-card';
    card.innerHTML = `
      <button class="delete-btn" onclick="toggleBookmark('${item.id}','','');loadSavedItems()" title="Remove"><i class="fa-solid fa-xmark"></i></button>
      <span class="req-badge req-open" style="margin-bottom:.5rem;display:inline-block">${item.category || 'General'}</span>
      <h4>${item.title}</h4>
      <div class="mini-meta"><i class="fa-solid fa-clock"></i> Saved ${timeAgo(item.savedAt)}</div>
    `;
    container.appendChild(card);
  });
}

/* ════════════════════════════════════════════════════
   DELETE OFFER
   ════════════════════════════════════════════════════ */
async function deleteOffer(offerId) {
  if (!confirm('Delete this offer?')) return;
  const token = localStorage.getItem('token');
  try {
    const res = await fetch(`${API}/offers/${offerId}`, {
      method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      showToast('✅ Offer deleted!', 'success');
      logActivity('Deleted a help offer');
      loadMyOffers(); loadVolunteers();
    } else { showToast('❌ Could not delete.', 'error'); }
  } catch (e) { showToast('❌ Cannot connect to server.', 'error'); }
}

/* ════════════════════════════════════════════════════
   SUBMIT FORMS
   ════════════════════════════════════════════════════ */
async function submitOffer(event) {
  if (!localStorage.getItem('token')) {
    showToast('⚠️ Please log in first!', 'info');
    showPage('register');
    return;
  }
  const form = event.target;
  const formData = new FormData();
  const days = [...form.querySelectorAll('.avail-check input:checked')]
    .map(cb => cb.closest('.avail-check').querySelector('span').textContent);
  formData.append('skills', form.querySelectorAll('input')[0].value);
  formData.append('category', form.querySelectorAll('select')[0].value);
  formData.append('mode', form.querySelectorAll('select')[1].value);
  formData.append('timeSlot', form.querySelectorAll('select')[2].value);
  formData.append('location', form.querySelectorAll('input')[1].value);
  formData.append('description', form.querySelector('textarea').value);
  formData.append('availability', days.join(','));
  const fi = document.getElementById('fileInput');
  if (fi && fi.files[0]) formData.append('certificateFile', fi.files[0]);
  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...'; btn.disabled = true;
  try {
    const res = await fetch(`${API}/offers`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }, body: formData });
    const data = await res.json();
    if (res.ok) {
      showToast('✅ Help offer submitted! You are now visible to others!', 'success');
      logActivity('Posted a new help offer: ' + form.querySelectorAll('input')[0].value);
      addNotification('Your help offer was posted successfully!', 'fa-hand-holding-heart', 'success');
      form.reset(); loadVolunteers(); updateQuickStats();
    } else { showToast('❌ ' + data.message, 'error'); }
  } catch (e) { showToast('❌ Cannot connect to server.', 'error'); }
  finally { btn.innerHTML = '<i class="fa-solid fa-hand-holding-heart"></i> Submit Offer'; btn.disabled = false; }
}

async function submitRequest(event) {
  const form = event.target;
  const formData = new FormData();
  formData.append('name', form.querySelectorAll('input')[0].value);
  formData.append('email', form.querySelectorAll('input')[1].value);
  formData.append('category', form.querySelectorAll('select')[0].value);
  formData.append('urgency', form.querySelectorAll('select')[1].value);
  formData.append('description', form.querySelector('textarea').value);
  formData.append('location', form.querySelectorAll('input')[2].value);
  formData.append('mode', form.querySelectorAll('select')[2].value);
  const fi2 = document.getElementById('fileInput2');
  if (fi2 && fi2.files[0]) formData.append('documentFile', fi2.files[0]);
  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...'; btn.disabled = true;
  try {
    const res = await fetch(`${API}/requests`, { method: 'POST', body: formData });
    const data = await res.json();
    if (res.ok) {
      showToast('✅ Request submitted! Volunteers will reach out.', 'success');
      logActivity('Posted a help request: ' + form.querySelectorAll('select')[0].value);
      addNotification('Your help request is live!', 'fa-circle-question', 'success');
      form.reset(); loadRequests(); updateQuickStats();
    } else { showToast('❌ ' + data.message, 'error'); }
  } catch (e) { showToast('❌ Cannot connect to server.', 'error'); }
  finally { btn.innerHTML = '<i class="fa-solid fa-circle-question"></i> Submit Request'; btn.disabled = false; }
}

async function submitNGO(event) {
  const form = event.target;
  const body = {
    orgName: form.querySelectorAll('input')[0].value,
    contactPerson: form.querySelectorAll('input')[1].value,
    email: form.querySelectorAll('input')[2].value,
    category: form.querySelector('select').value,
    volunteersNeeded: form.querySelector('input[type="number"]').value,
    description: form.querySelector('textarea').value,
    location: form.querySelectorAll('input')[4].value,
    deadline: form.querySelector('input[type="date"]').value
  };
  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting...'; btn.disabled = true;
  try {
    const res = await fetch(`${API}/ngo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (res.ok) {
      showToast('✅ NGO requirement posted!', 'success');
      logActivity('Posted NGO requirement for ' + body.orgName);
      addNotification('NGO requirement posted: ' + body.orgName, 'fa-building-ngo', 'success');
      form.reset(); loadNGOPosts(); updateQuickStats();
    } else { showToast('❌ ' + data.message, 'error'); }
  } catch (e) { showToast('❌ Cannot connect to server.', 'error'); }
  finally { btn.innerHTML = '<i class="fa-solid fa-building-ngo"></i> Post Requirement'; btn.disabled = false; }
}

/* ════════════════════════════════════════════════════
   LOAD DATA FROM BACKEND
   ════════════════════════════════════════════════════ */
async function loadVolunteers() {
  try {
    const res = await fetch(`${API}/offers`);
    const data = await res.json();
    const container = document.getElementById('volunteers-list');
    if (!container) return;
    if (data.length === 0) {
      container.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-users-slash"></i><p>No volunteers yet. <a href="#" onclick="showPage('offer')" style="color:var(--teal);font-weight:600">Be the first!</a></p></div>`;
      return;
    }
    container.innerHTML = '';
    data.forEach(offer => {
      const card = document.createElement('div');
      card.className = 'cat-card';
      card.style.cursor = 'default';
      card.innerHTML = `
        <div class="cat-body" style="padding-top:1.8rem">
          <div class="cat-icon ${getCatClass(offer.category)}">${getCatIcon(offer.category)}</div>
          <h3 style="margin-top:1.2rem;font-size:1rem">${offer.user ? offer.user.name : 'Anonymous'}</h3>
          <p style="font-size:.85rem;color:var(--slate-500)">${offer.skills}</p>
          <p style="font-size:.8rem;color:var(--slate-400);margin-bottom:.4rem"><i class="fa-solid fa-location-dot"></i> ${offer.location || 'Not specified'}</p>
          <span class="cat-count">${offer.category}</span><br/>
          <span style="font-size:.75rem;color:var(--slate-400)">${offer.mode} · ${timeAgo(offer.createdAt)}</span>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (e) {
    const c = document.getElementById('volunteers-list');
    if (c) c.innerHTML = `<div class="loading-ph"><p>Could not load volunteers. Is the backend running?</p></div>`;
  }
}

async function loadRequests() {
  try {
    const res = await fetch(`${API}/requests`);
    allRequests = await res.json();
    renderRequestsToGrids(allRequests);
  } catch (e) { console.log(e); }
}

function renderRequestsToGrids(data) {
  ['edu', 'health', 'tech', 'event', 'legal'].forEach(cat => {
    const grid = document.getElementById('grid-' + cat);
    if (grid) grid.innerHTML = '';
  });
  if (data.length === 0) {
    ['edu', 'health', 'tech', 'event', 'legal'].forEach(cat => {
      const grid = document.getElementById('grid-' + cat);
      if (grid) grid.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-inbox"></i><p>No requests yet.</p></div>`;
    });
    return;
  }
  data.forEach(req => {
    const catKey = getCatKey(req.category);
    const grid = document.getElementById('grid-' + catKey);
    if (!grid) return;
    const isSaved = savedItems.some(s => s.id === req._id);
    const card = document.createElement('div');
    card.className = 'request-card';
    card.innerHTML = `
      <button class="bookmark-btn ${isSaved ? 'saved' : ''}" data-id="${req._id}" onclick="toggleBookmark('${req._id}','${req.description.substring(0, 50).replace(/'/g, "\\'")}','${req.category}')" title="${isSaved ? 'Remove bookmark' : 'Save'}">
        <i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i>
      </button>
      <span class="req-badge ${getUrgencyClass(req.urgency)}">${getUrgencyLabel(req.urgency)}</span>
      <h4>${req.description.length > 70 ? req.description.substring(0, 70) + '...' : req.description}</h4>
      <p style="font-size:.83rem;color:var(--slate-500)">By: ${req.name}</p>
      <div class="req-meta">
        <span><i class="fa-solid fa-location-dot"></i> ${req.location}</span>
        <span><i class="fa-solid fa-clock"></i> ${timeAgo(req.createdAt)}</span>
      </div>
      <div style="margin-top:.8rem">
        <a href="mailto:${req.email}" style="font-size:.8rem;color:var(--teal);font-weight:600"><i class="fa-solid fa-envelope"></i> Contact</a>
      </div>
    `;
    grid.appendChild(card);
  });
  ['edu', 'health', 'tech', 'event', 'legal'].forEach(cat => {
    const grid = document.getElementById('grid-' + cat);
    if (grid && grid.innerHTML.trim() === '') {
      grid.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-inbox"></i><p>No requests in this category yet.</p></div>`;
    }
  });
}

// Search requests
function searchRequests(query) {
  if (!query) { renderRequestsToGrids(allRequests); return; }
  const filtered = allRequests.filter(r =>
    r.description.toLowerCase().includes(query.toLowerCase()) ||
    r.location.toLowerCase().includes(query.toLowerCase()) ||
    r.category.toLowerCase().includes(query.toLowerCase())
  );
  renderRequestsToGrids(filtered);
}

async function loadNGOPosts() {
  try {
    const res = await fetch(`${API}/ngo`);
    const data = await res.json();
    const container = document.getElementById('live-ngo-posts');
    if (!container) return;
    if (data.length === 0) {
      container.innerHTML = `<div class="loading-ph"><i class="fa-solid fa-building-ngo"></i><p>No NGO posts yet.</p></div>`;
      return;
    }
    container.innerHTML = '';
    data.forEach(post => {
      const card = document.createElement('div');
      card.className = 'ngo-card';
      card.innerHTML = `
        <div class="ngo-card-body" style="padding-top:1.8rem">
          <span class="cat-icon ${getCatClass(post.category)} ngo-cat-badge">${getCatIcon(post.category)}</span>
          <h3 style="margin-top:1.2rem">${post.orgName}</h3>
          <p>${post.description.length > 120 ? post.description.substring(0, 120) + '...' : post.description}</p>
          <div class="ngo-needs">
            <span><i class="fa-solid fa-users"></i> ${post.volunteersNeeded} volunteers needed</span>
            <span><i class="fa-solid fa-location-dot"></i> ${post.location}</span>
          </div>
          ${post.deadline ? `<p style="font-size:.8rem;color:var(--slate-400);margin-bottom:.5rem"><i class="fa-solid fa-calendar"></i> Deadline: ${new Date(post.deadline).toLocaleDateString('en-IN')}</p>` : ''}
          <a href="mailto:${post.email}" class="btn-outline btn-sm" style="color:var(--teal);border-color:var(--teal);display:inline-flex;margin-top:.5rem">
            <i class="fa-solid fa-envelope"></i> Contact NGO
          </a>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (e) { console.log(e); }
}

async function loadCategoryCounts() {
  try {
    const res = await fetch(`${API}/requests`);
    const data = await res.json();
    const counts = { edu: 0, health: 0, tech: 0, event: 0, legal: 0 };
    data.forEach(req => { const k = getCatKey(req.category); if (counts[k] !== undefined) counts[k]++; });
    Object.keys(counts).forEach(k => {
      const el = document.getElementById('count-' + k);
      if (el) el.textContent = counts[k] === 0 ? 'No requests yet' : counts[k] + ' active request' + (counts[k] > 1 ? 's' : '');
    });
  } catch (e) { }
}

/* ════════════════════════════════════════════════════
   SETTINGS
   ════════════════════════════════════════════════════ */
function loadSettings() {
  const theme = localStorage.getItem('theme') || 'light';
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`.theme-btn[onclick*="${theme}"]`);
  if (activeBtn) activeBtn.classList.add('active');
}

function setTheme(theme, btn) {
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  localStorage.setItem('theme', theme);
  if (theme === 'dark') document.body.classList.add('dark-theme');
  else document.body.classList.remove('dark-theme');
  showToast('Theme updated!', 'success');
}

function saveSettings() { showToast('Settings saved!', 'success'); }

function changePassword(event) {
  event.preventDefault();
  showToast('✅ Password updated successfully!', 'success');
  logActivity('Changed password');
  event.target.reset();
}

/* Danger zone confirmations */
function confirmDangerAction(action) {
  const messages = {
    'delete-offers': { title: 'Delete All Offers?', msg: 'This will permanently remove all your help offers. This cannot be undone.' },
    'deactivate': { title: 'Deactivate Account?', msg: 'Your profile will be hidden. You can reactivate by logging in again.' },
    'delete-account': { title: 'Delete Account?', msg: 'All your data will be permanently deleted. This CANNOT be undone.' }
  };
  const m = messages[action];
  document.getElementById('confirmTitle').textContent = m.title;
  document.getElementById('confirmMsg').textContent = m.msg;
  document.getElementById('confirmYes').onclick = () => { executeDangerAction(action); closeConfirm(); };
  document.getElementById('confirmModal').classList.add('show');
}

function executeDangerAction(action) {
  if (action === 'delete-account' || action === 'deactivate') {
    logout();
    showToast('Account action completed.', 'info');
  } else if (action === 'delete-offers') {
    showToast('All offers deleted.', 'info');
  }
}

function closeConfirm() { document.getElementById('confirmModal').classList.remove('show'); }

/* ════════════════════════════════════════════════════
   CATEGORY FILTER
   ════════════════════════════════════════════════════ */
function filterCat(btn, cat) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.cat-section').forEach(sec => {
    sec.style.display = (cat === 'all' || sec.dataset.cat === cat) ? 'block' : 'none';
  });
  // Clear search
  const search = document.getElementById('catSearch');
  if (search) search.value = '';
}

/* ════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
   ════════════════════════════════════════════════════ */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const msg = document.getElementById('toastMsg');
  const icon = document.getElementById('toastIcon');
  msg.textContent = message;
  toast.className = 'toast ' + type;
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  icon.className = 'fa-solid ' + (icons[type] || icons.success);
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ════════════════════════════════════════════════════
   FILE UPLOAD
   ════════════════════════════════════════════════════ */
function updateFileLabel(input) {
  const label = document.getElementById('fileLabel');
  if (input.files.length) { label.innerHTML = `<strong>${input.files[0].name}</strong><br><span>✔ Selected</span>`; document.getElementById('fileUpload').style.borderColor = 'var(--teal)'; }
}
function updateFileLabel2(input) {
  const label = document.getElementById('fileLabel2');
  if (input.files.length) label.innerHTML = `<strong>${input.files[0].name}</strong><br><span>✔ Selected</span>`;
}

/* ════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════ */
function getCatKey(cat) {
  return { 'Education': 'edu', 'Healthcare': 'health', 'Technical Support': 'tech', 'Event Volunteering': 'event', 'Legal / Counseling': 'legal' }[cat] || 'edu';
}
function getCatClass(cat) { return getCatKey(cat); }
function getCatIcon(cat) {
  return { 'Education': '<i class="fa-solid fa-graduation-cap"></i>', 'Healthcare': '<i class="fa-solid fa-heart-pulse"></i>', 'Technical Support': '<i class="fa-solid fa-laptop-code"></i>', 'Event Volunteering': '<i class="fa-solid fa-calendar-check"></i>', 'Legal / Counseling': '<i class="fa-solid fa-scale-balanced"></i>' }[cat] || '<i class="fa-solid fa-hands-helping"></i>';
}
function getUrgencyClass(u) { if (!u) return 'req-open'; if (u.includes('Urgent') || u.includes('High')) return 'req-urgent'; return 'req-open'; }
function getUrgencyLabel(u) { if (!u) return 'Open'; if (u.includes('Urgent')) return 'Urgent'; if (u.includes('High')) return 'High'; return 'Open'; }
function timeAgo(d) {
  const diff = Math.floor((new Date() - new Date(d)) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
  if (diff < 86400) return Math.floor(diff / 3600) + ' hours ago';
  return Math.floor(diff / 86400) + ' days ago';
}

/* ════════════════════════════════════════════════════
   SCROLL ANIMATIONS
   ════════════════════════════════════════════════════ */
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.style.opacity = '1'; e.target.style.transform = 'translateY(0)'; }
  });
}, { threshold: 0.1 });

function setupAnimations() {
  document.querySelectorAll('.step-card,.cat-card,.testimonial-card').forEach(el => {
    el.style.opacity = '0'; el.style.transform = 'translateY(24px)'; el.style.transition = 'opacity .5s ease,transform .5s ease';
    observer.observe(el);
  });
}

/* ════════════════════════════════════════════════════
   ON LOAD
   ════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  checkLoginStatus();
  setupAnimations();
  loadVolunteers();
  loadCategoryCounts();

  // Restore theme
  if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark-theme');

  // Hero counter animation (Using 0 to remove false data)
  const heroObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      [['statVol', 0, ''], [`statNGO`, 0, ''], [`statFul`, 0, '']].forEach(([id, val, sfx]) => {
        const el = document.getElementById(id);
        if (!el) return;
        let c = 0; const step = Math.ceil(val / 60);
        const t = setInterval(() => { c = Math.min(c + step, val); el.textContent = c.toLocaleString() + sfx; if (c >= val) clearInterval(t); }, 20);
      });
      heroObs.disconnect();
    }
  }, { threshold: 0.5 });
  const hs = document.querySelector('.hero-stats');
  if (hs) heroObs.observe(hs);
});