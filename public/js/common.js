// Shared helpers used by every page: talking to the API, login state, cart, navbar.

const TOKEN_KEY = 'furnitopia_token';
const USER_KEY = 'furnitopia_user';
const CART_KEY = 'furnitopia_cart';

// ---- talk to the backend ----
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch('/api' + path, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
}

// ---- login state ----
function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) { return null; }
}
function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.href = '/';
}

// ---- cart (kept in the browser; the server re-checks prices at checkout) ----
function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
}
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderNav();
}
function addToCart(product, qty) {
  const cart = getCart();
  const line = cart.find((l) => l.id === product._id);
  if (line) line.qty = Math.min(20, line.qty + qty);
  else cart.push({ id: product._id, name: product.name, price: product.price, icon: product.icon, qty });
  saveCart(cart);
}

// ---- small helpers ----
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function money(amount) { return '₹' + Number(amount).toLocaleString('en-IN'); }
function stars(rating) {
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}
function toast(message) {
  let box = document.getElementById('toast');
  if (!box) { box = document.createElement('div'); box.id = 'toast'; document.body.appendChild(box); }
  box.textContent = message;
  box.classList.add('show');
  setTimeout(() => box.classList.remove('show'), 2200);
}

// ---- navbar ----
function renderNav() {
  const user = getUser();
  const count = getCart().reduce((sum, l) => sum + l.qty, 0);
  const holder = document.getElementById('nav');
  if (!holder) return;
  holder.innerHTML = `
    <nav class="nav"><div class="container">
      <a class="brand" href="/">🛋️ Furnitopia</a>
      <div class="nav-links">
        <a href="/">Shop</a>
        <a href="/cart.html">Cart${count ? `<span class="badge">${count}</span>` : ''}</a>
        ${user && user.role === 'admin' ? '<a href="/admin.html">Admin</a>' : ''}
        ${user
          ? `<a href="/account.html">${escapeHtml(user.name)}</a><button id="logoutBtn">Logout</button>`
          : '<a href="/login.html">Login</a><a href="/register.html">Register</a>'}
      </div>
    </div></nav>`;
  const button = document.getElementById('logoutBtn');
  if (button) button.addEventListener('click', logout);
}
document.addEventListener('DOMContentLoaded', renderNav);
