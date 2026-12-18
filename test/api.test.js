// Run with:  npm test      (no MongoDB needed; models are replaced by an in-memory fake)
process.env.JWT_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const fakes = require('./fakeModels');
const app = require('../app');

let base, server;
test.before(async () => {
  server = app.listen(0);
  base = 'http://127.0.0.1:' + server.address().port;
  await fakes.User.create({ name: 'Admin', email: 'admin@t.com', passwordHash: await bcrypt.hash('Admin@123', 4), role: 'admin' });
  await fakes.Product.insertMany([
    { name: 'Blue Sofa', category: 'Sofas', price: 30000, stock: 3, description: 'soft' },
    { name: 'Oak Bed', category: 'Beds', price: 20000, stock: 10, description: 'solid wood' },
    { name: 'Desk Chair', category: 'Chairs', price: 5000, stock: 1, description: 'ergonomic' },
  ]);
});
test.after(() => server.close());

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
const ctx = {};

test('register, duplicate and validation', async () => {
  let r = await call('POST', '/api/auth/register', { name: 'Asha', email: 'ASHA@x.com', password: 'secret1' });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.rewardPoints, 100);
  assert.equal(r.data.user.email, 'asha@x.com');
  ctx.token = r.data.token;
  r = await call('POST', '/api/auth/register', { name: 'Asha', email: 'asha@x.com', password: 'secret1' });
  assert.equal(r.status, 409);
  r = await call('POST', '/api/auth/register', { name: 'B', email: 'b@x.com', password: '123' });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/auth/register', { name: 'B', email: 'not-an-email', password: '123456' });
  assert.equal(r.status, 400);
});

test('login and /me', async () => {
  let r = await call('POST', '/api/auth/login', { email: 'asha@x.com', password: 'wrong' });
  assert.equal(r.status, 401);
  r = await call('POST', '/api/auth/login', { email: 'asha@x.com', password: 'secret1' });
  assert.equal(r.status, 200);
  r = await call('GET', '/api/auth/me', null, ctx.token);
  assert.equal(r.data.user.name, 'Asha');
  assert.equal(r.data.user.passwordHash, undefined);
  r = await call('GET', '/api/auth/me');
  assert.equal(r.status, 401);
  r = await call('GET', '/api/auth/me', null, 'garbage');
  assert.equal(r.status, 401);
});

test('browse, search, filter, sort', async () => {
  let r = await call('GET', '/api/products');
  assert.equal(r.data.length, 3);
  r = await call('GET', '/api/products?search=wood');
  assert.deepEqual(r.data.map((p) => p.name), ['Oak Bed']);
  r = await call('GET', '/api/products?category=Sofas');
  assert.equal(r.data.length, 1);
  r = await call('GET', '/api/products?sort=price_asc');
  assert.deepEqual(r.data.map((p) => p.price), [5000, 20000, 30000]);
  r = await call('GET', '/api/products?search=' + encodeURIComponent('.*'));
  assert.equal(r.data.length, 0); // regex characters are escaped, not executed
  ctx.sofa = (await call('GET', '/api/products?category=Sofas')).data[0];
  r = await call('GET', '/api/products/' + ctx.sofa._id);
  assert.equal(r.data.name, 'Blue Sofa');
  assert.equal((await call('GET', '/api/products/123')).status, 404);
});

test('admin-only product management', async () => {
  const newP = { name: 'Lamp', category: 'Decor', price: 999, stock: 5 };
  assert.equal((await call('POST', '/api/products', newP)).status, 401);
  assert.equal((await call('POST', '/api/products', newP, ctx.token)).status, 403);
  const admin = (await call('POST', '/api/auth/login', { email: 'admin@t.com', password: 'Admin@123' })).data.token;
  let r = await call('POST', '/api/products', { ...newP, price: -5 }, admin);
  assert.equal(r.status, 400);
  r = await call('POST', '/api/products', newP, admin);
  assert.equal(r.status, 201);
  const id = r.data._id;
  r = await call('PUT', '/api/products/' + id, { ...newP, price: 1200 }, admin);
  assert.equal(r.data.price, 1200);
  r = await call('DELETE', '/api/products/' + id, null, admin);
  assert.equal(r.status, 200);
  assert.equal((await call('GET', '/api/products/' + id)).status, 404);
});

test('reviews update the average rating', async () => {
  const url = `/api/products/${ctx.sofa._id}/reviews`;
  assert.equal((await call('POST', url, { rating: 5 })).status, 401);
  assert.equal((await call('POST', url, { rating: 6 }, ctx.token)).status, 400);
  let r = await call('POST', url, { rating: 4, comment: 'Nice <b>sofa</b>' }, ctx.token);
  assert.equal(r.status, 201);
  assert.equal((await call('POST', url, { rating: 5 }, ctx.token)).status, 409);
  const p = (await call('GET', '/api/products/' + ctx.sofa._id)).data;
  assert.equal(p.rating, 4);
  assert.equal(p.numReviews, 1);
  assert.equal((await call('GET', url)).data.length, 1);
});

test('checkout: server prices, points rules, stock', async () => {
  const bed = (await call('GET', '/api/products?category=Beds')).data[0];
  const chair = (await call('GET', '/api/products?category=Chairs')).data[0];
  assert.equal((await call('POST', '/api/orders', { items: [] }, ctx.token)).status, 400);
  assert.equal((await call('POST', '/api/orders', { items: [{ productId: bed._id, qty: 99 }] }, ctx.token)).status, 400);
  assert.equal((await call('POST', '/api/orders', { items: [{ productId: chair._id, qty: 2 }] }, ctx.token)).status, 409);

  // 1 bed = 20000. Asks for 5000 points but only has 100 -> uses 100. Pays 19900, earns 995.
  let r = await call('POST', '/api/orders', { items: [{ productId: bed._id, qty: 1 }], usePoints: 5000 }, ctx.token);
  assert.equal(r.status, 201);
  assert.equal(r.data.order.subtotal, 20000);
  assert.equal(r.data.order.pointsUsed, 100);
  assert.equal(r.data.order.total, 19900);
  assert.equal(r.data.order.pointsEarned, 995);
  assert.equal(r.data.rewardPoints, 100 - 100 + 995);

  const after = (await call('GET', '/api/products/' + bed._id)).data;
  assert.equal(after.stock, 9);

  // last chair: first buyer wins, second is refused
  assert.equal((await call('POST', '/api/orders', { items: [{ productId: chair._id, qty: 1 }] }, ctx.token)).status, 201);
  assert.equal((await call('POST', '/api/orders', { items: [{ productId: chair._id, qty: 1 }] }, ctx.token)).status, 409);

  // points now = 995 + 250 (earned on the chair) = 1245. Asking for far more uses only 1245.
  const bed2 = await call('POST', '/api/orders', { items: [{ productId: bed._id, qty: 1 }], usePoints: 999999 }, ctx.token);
  assert.equal(bed2.data.order.pointsUsed, 1245);

  // the half-order cap: a 5000 order with 100000 points can use at most 2500
  await fakes.User.findByIdAndUpdate(bed2.data.order.user, { $inc: { rewardPoints: 100000 } });
  const cheap = await call('POST', '/api/products', { name: 'Stool', category: 'Chairs', price: 5000, stock: 5 },
    (await call('POST', '/api/auth/login', { email: 'admin@t.com', password: 'Admin@123' })).data.token);
  const capped = await call('POST', '/api/orders', { items: [{ productId: cheap.data._id, qty: 1 }], usePoints: 100000 }, ctx.token);
  assert.equal(capped.data.order.pointsUsed, 2500);

  r = await call('GET', '/api/orders/mine', null, ctx.token);
  assert.equal(r.data.length, 4);
});
