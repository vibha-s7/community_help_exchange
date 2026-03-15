/* =====================================================
   COMMUNITY HELP EXCHANGE — JAVASCRIPT
   ===================================================== */

/* ─── Page Navigation ─────────────────────────────── */
function showPage(pageId) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Show target page
  const target = document.getElementById('page-' + pageId);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // Update nav active link
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageId);
  });
  // Close mobile menu
  document.getElementById('navLinks').classList.remove('open');
}

/* ─── Navbar scroll shadow ────────────────────────── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  navbar.classList.toggle('scrolled', window.scrollY > 20);
});

/* ─── Hamburger toggle ────────────────────────────── */
document.getElementById('hamburger').addEventListener('click', function () {
  const links = document.getElementById('navLinks');
  links.classList.toggle('open');
  // Animate hamburger
  this.classList.toggle('open');
});

/* ─── Role selector ───────────────────────────────── */
function selectRole(btn) {
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

/* ─── Form submit handler ─────────────────────────── */
function handleFormSubmit(event, formType) {
  event.preventDefault();
  const messages = {
    register: '🎉 Account created! Welcome to the community.',
    offer:    '✅ Your help offer has been submitted!',
    request:  '✅ Your request has been posted. We\'ll be in touch.',
    ngo:      '✅ NGO requirement posted successfully!'
  };
  showToast(messages[formType] || 'Submitted successfully!');
  event.target.reset();
}

/* ─── Toast notification ──────────────────────────── */
function showToast(message) {
  const toast = document.getElementById('toast');
  const msg   = document.getElementById('toastMsg');
  msg.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ─── File upload label update ────────────────────── */
function updateFileLabel(input) {
  const label = document.getElementById('fileLabel');
  if (input.files.length) {
    label.innerHTML = `<strong>${input.files[0].name}</strong><br><span>File selected ✔</span>`;
    document.getElementById('fileUpload').style.borderColor = 'var(--teal)';
  }
}
function updateFileLabel2(input) {
  const label = document.getElementById('fileLabel2');
  if (input.files.length) {
    label.innerHTML = `<strong>${input.files[0].name}</strong><br><span>File selected ✔</span>`;
  }
}

/* ─── Category filter ─────────────────────────────── */
function filterCat(btn, cat) {
  // Update buttons
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  // Show/hide sections
  document.querySelectorAll('.cat-section').forEach(sec => {
    if (cat === 'all' || sec.dataset.cat === cat) {
      sec.style.display = 'block';
      sec.style.animation = 'fadeUp .35s ease both';
    } else {
      sec.style.display = 'none';
    }
  });
}

/* ─── NGO Modal ───────────────────────────────────── */
const ngoData = {
  ngo1: {
    name: 'Shiksha Foundation',
    desc: 'We are looking for dedicated tutors and mentors in Mathematics, Science, and English for underprivileged children aged 8–16 across Pune, Nashik, and Aurangabad.',
    needs: 'Tutors (12), Event coordinators (3)',
    contact: 'connect@shikshainfo.org'
  },
  ngo2: {
    name: 'Arogya Seva Trust',
    desc: 'Our next free healthcare camps are planned for April 10–12 in Satara and Sangli districts. We need volunteer doctors, nurses, pharmacists, and camp support staff.',
    needs: 'Doctors (4), Nurses (6), Support (10)',
    contact: 'volunteer@arogyaseva.org'
  },
  ngo3: {
    name: 'Digital India Seva',
    desc: 'We train rural women and youth in digital literacy across 5 districts. Looking for IT trainers, web developers, and content creators to join our next cohort.',
    needs: 'IT Trainers (8), Developers (3)',
    contact: 'team@digitalseva.org'
  }
};

function showModal(id) {
  const data = ngoData[id];
  if (!data) return;
  document.getElementById('modalContent').innerHTML = `
    <h3>${data.name}</h3>
    <p>${data.desc}</p>
    <div style="background:var(--teal-light);border-radius:8px;padding:1rem;margin-bottom:1.2rem">
      <p style="color:var(--teal);font-weight:600;margin:0">Volunteers needed: ${data.needs}</p>
    </div>
    <p style="font-size:.88rem;color:var(--slate-500)">To express interest, reach out directly or fill in the volunteer form.</p>
    <div style="display:flex;gap:.75rem;flex-wrap:wrap">
      <button class="btn-primary btn-sm" onclick="showPage('offer');closeModal()">
        <i class="fa-solid fa-hand-holding-heart"></i> Volunteer Now
      </button>
      <a href="mailto:${data.contact}" class="btn-outline btn-sm" style="color:var(--teal);border-color:var(--teal)">
        <i class="fa-solid fa-envelope"></i> Email NGO
      </a>
    </div>
  `;
  document.getElementById('modalOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

/* ─── Scroll-triggered animation ─────────────────── */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity    = '1';
      entry.target.style.transform  = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

function setupAnimations() {
  document.querySelectorAll(
    '.step-card, .cat-card, .testimonial-card, .ngo-card, .request-card'
  ).forEach(el => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity .5s ease, transform .5s ease';
    observer.observe(el);
  });
}

// Run animations once DOM is ready
document.addEventListener('DOMContentLoaded', setupAnimations);

/* ─── Animated counters in hero stats ────────────── */
function animateCount(el, target, suffix) {
  let current = 0;
  const step  = Math.ceil(target / 60);
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current.toLocaleString() + suffix;
    if (current >= target) clearInterval(timer);
  }, 20);
}

// Trigger when hero is in view
const heroObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) {
    const stats = [
      { el: document.querySelectorAll('.stat strong')[0], val: 4800, suffix: '+' },
      { el: document.querySelectorAll('.stat strong')[1], val: 320,  suffix: '+' },
      { el: document.querySelectorAll('.stat strong')[2], val: 9600, suffix: '+' }
    ];
    stats.forEach(s => { if (s.el) animateCount(s.el, s.val, s.suffix); });
    heroObserver.disconnect();
  }
}, { threshold: 0.5 });

const heroStats = document.querySelector('.hero-stats');
if (heroStats) heroObserver.observe(heroStats);

/* ─── Navbar link handler ─────────────────────────── */
// Prevent default anchor behavior for page links
document.querySelectorAll('a[onclick]').forEach(a => {
  a.addEventListener('click', e => e.preventDefault());
});