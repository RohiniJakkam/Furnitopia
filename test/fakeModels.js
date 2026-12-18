// A tiny in-memory stand-in for the Mongoose models, used ONLY by api.test.js so the
// routes can be tested without a MongoDB server. The real app never loads this file.
const crypto = require('crypto');
const path = require('path');

const newId = () => crypto.randomBytes(12).toString('hex');

function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some((f) => matches(doc, f));
    if (value && typeof value === 'object' && '$regex' in value) return new RegExp(value.$regex, value.$options).test(doc[key] || '');
    if (value && typeof value === 'object' && '$gte' in value) return doc[key] >= value.$gte;
    return String(doc[key]) === String(value);
  });
}

function applyUpdate(doc, update) {
  const set = update.$set || Object.fromEntries(Object.entries(update).filter(([k]) => !k.startsWith('$')));
  Object.assign(doc, set);
  for (const [k, v] of Object.entries(update.$inc || {})) doc[k] = (doc[k] || 0) + v;
  doc.updatedAt = new Date();
}

class Query {
  constructor(run) { this.run = run; this.sortSpec = null; }
  sort(spec) { this.sortSpec = spec; return this; }
  select() { return this; }
  then(resolve, reject) {
    Promise.resolve().then(() => {
      let result = this.run();
      if (this.sortSpec && Array.isArray(result)) {
        const [[key, dir]] = Object.entries(this.sortSpec);
        result = [...result].sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir);
      }
      return result;
    }).then(resolve, reject);
  }
}

function makeModel(defaults) {
  const store = [];
  const clone = (d) => (d ? Object.assign({}, d) : null);
  return {
    store,
    async create(data) {
      const doc = { ...defaults, ...data, _id: newId(), createdAt: new Date(), updatedAt: new Date() };
      store.push(doc);
      return clone(doc);
    },
    async insertMany(list) { for (const d of list) await this.create(d); },
    async deleteMany() { store.length = 0; },
    find: (filter = {}) => new Query(() => store.filter((d) => matches(d, filter)).map(clone)),
    findOne: (filter) => new Query(() => clone(store.find((d) => matches(d, filter)))),
    findById: (id) => new Query(() => clone(store.find((d) => d._id === String(id)))),
    findByIdAndUpdate: (id, update, opts = {}) => new Query(() => {
      const doc = store.find((d) => d._id === String(id));
      if (!doc) return null;
      const before = clone(doc); applyUpdate(doc, update); return opts.new ? clone(doc) : before;
    }),
    findOneAndUpdate: (filter, update, opts = {}) => new Query(() => {
      const doc = store.find((d) => matches(d, filter));
      if (!doc) return null;
      const before = clone(doc); applyUpdate(doc, update); return opts.new ? clone(doc) : before;
    }),
    findByIdAndDelete: (id) => new Query(() => {
      const i = store.findIndex((d) => d._id === String(id));
      return i < 0 ? null : clone(store.splice(i, 1)[0]);
    }),
  };
}

const root = path.join(__dirname, '..', 'models');
const fakes = {
  User: makeModel({ role: 'customer', rewardPoints: 0 }),
  Product: makeModel({ description: '', icon: '🪑', color: '#E8EEF9', rating: 0, numReviews: 0 }),
  Review: makeModel({ comment: '' }),
  Order: makeModel({ pointsUsed: 0, pointsEarned: 0 }),
};
for (const [name, model] of Object.entries(fakes)) {
  const file = path.join(root, name + '.js');
  require.cache[require.resolve(file)] = { id: file, filename: file, loaded: true, exports: model };
}
module.exports = fakes;
