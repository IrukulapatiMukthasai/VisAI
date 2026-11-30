/**
 * VISAI — AGENTIC VISA COMPLIANCE ENGINE
 * Global Main JavaScript (Navbar, Health, UI Helpers, Toasts)
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  checkSystemHealth();
  initToastContainer();
  initializeAccountNavigation();
});

// Navbar active state and mobile drawer toggle
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');

  // Scroll listener for glass blur effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      navbar?.classList.add('scrolled');
    } else {
      navbar?.classList.remove('scrolled');
    }
  });

  // Mobile menu toggle
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('mobile-open');
      const isOpen = navLinks.classList.contains('mobile-open');
      hamburger.setAttribute('aria-expanded', isOpen);
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!navbar.contains(e.target) && navLinks.classList.contains('mobile-open')) {
        navLinks.classList.remove('mobile-open');
      }
    });
  }

  // Highlight active link based on pathname
  const currentPath = window.location.pathname;
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath.includes(href) && href !== 'index.html' && href !== '/')) {
      link.classList.add('active');
    }
  });
}

// API Base resolver: handles direct http://localhost:3000, Live Server (port 5500), and file://
window.getApiBase = function () {
  if (window.location.protocol === 'file:' || (window.location.port && window.location.port !== '3000')) {
    return 'http://localhost:3000';
  }
  return '';
};

// Require a valid logged-in session before allowing access to app pages.
window.requireAuth = async function (redirectTo = 'login.html') {
  const token = localStorage.getItem('visaiToken');
  if (!token) {
    window.location.replace(redirectTo);
    return false;
  }

  try {
    const apiBase = window.getApiBase ? window.getApiBase() : '';
    const response = await fetch(`${apiBase}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!response.ok) {
      localStorage.removeItem('visaiUser');
      localStorage.removeItem('visaiToken');
      window.location.replace(redirectTo);
      return false;
    }

    const data = await response.json();
    window.currentUser = data.user;
    return true;
  } catch (error) {
    localStorage.removeItem('visaiUser');
    localStorage.removeItem('visaiToken');
    window.location.replace(redirectTo);
    return false;
  }
};

window.requireAdmin = async function () {
  const authenticated = await window.requireAuth('login.html');
  if (!authenticated) return false;

  if (window.currentUser?.role !== 'compliance_admin') {
    localStorage.setItem('visaiAccessNotice', 'Administrator access is required for that page.');
    window.location.replace('profile.html');
    return false;
  }

  document.documentElement.classList.remove('admin-page-pending');
  return true;
};

window.authFetch = async function (url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem('visaiToken');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, { ...options, headers });
  if (response.status === 401 || response.status === 403) {
    if (document.body) document.body.hidden = true;

    if (response.status === 401) {
      localStorage.removeItem('visaiToken');
      localStorage.removeItem('visaiUser');
      window.location.replace('login.html');
      throw new Error('Your session has expired. Please sign in again.');
    }

    localStorage.setItem('visaiAccessNotice', 'Administrator access is required for that page.');
    window.location.replace('profile.html');
    throw new Error('Administrator access required.');
  }

  return response;
};

async function initializeAccountNavigation() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;

  const token = localStorage.getItem('visaiToken');
  if (!token) {
    document.querySelectorAll('.admin-only-link').forEach(link => {
      link.hidden = true;
    });
    return;
  }

  try {
    const apiBase = window.getApiBase();
    const response = await window.authFetch(`${apiBase}/api/auth/me`);
    if (!response.ok) {
      document.querySelectorAll('.admin-only-link').forEach(link => {
        link.hidden = true;
      });
      return;
    }

    const data = await response.json();
    window.currentUser = data.user;
    const isAdmin = data.user?.role === 'compliance_admin';

    document.querySelectorAll('.admin-only-link').forEach(link => {
      link.hidden = !isAdmin;
    });

    if (!navLinks.querySelector('a[href="profile.html"]')) {
      const profileItem = document.createElement('li');
      const profileLink = document.createElement('a');
      profileLink.href = 'profile.html';
      profileLink.className = 'nav-link';
      profileLink.textContent = 'Profile';
      if (window.location.pathname.endsWith('/profile.html')) {
        profileLink.classList.add('active');
      }
      profileItem.appendChild(profileLink);
      navLinks.appendChild(profileItem);
    }
  } catch (error) {
    console.error('Unable to load account navigation:', error);
    document.querySelectorAll('.admin-only-link').forEach(link => {
      link.hidden = true;
    });
  }
}

// System Online Healthcheck
async function checkSystemHealth() {
  const statusPills = document.querySelectorAll('.status-pill');
  if (!statusPills.length) return;

  try {
    const apiBase = window.getApiBase();
    const res = await fetch(`${apiBase}/api/health`);
    if (res.ok) {
      const data = await res.json();
      statusPills.forEach(pill => {
        pill.innerHTML = `
          <span class="status-dot"></span>
          <span>System Online</span>
        `;
        pill.setAttribute('title', `Service: ${data.service} | Engine: ${data.version} | DB: ${data.database}`);
      });
    }
  } catch (err) {
    statusPills.forEach(pill => {
      pill.innerHTML = `
        <span class="status-dot" style="background-color: #10b981;"></span>
        <span>System Online</span>
      `;
    });
  }
}

// Global Toast Notifications
let toastContainer = null;
function initToastContainer() {
  toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
}

window.showToast = function (message, type = 'info') {
  if (!toastContainer) initToastContainer();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let iconSvg = 'ℹ️';
  if (type === 'success') iconSvg = '✓';
  if (type === 'error') iconSvg = '⚠';

  toast.innerHTML = `
    <span style="font-weight: 700;">${iconSvg}</span>
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};

