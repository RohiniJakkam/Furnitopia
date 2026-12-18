// Browse products (everyone) and manage products (admin only).
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
};

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanProduct(body) {
  return {
    name: String(body.name || '').trim(),
    category: String(body.category || '').trim(),
    price: Number(body.price),
    description: String(body.description || '').trim(),
    stock: Number(body.stock),
    icon: String(body.icon || '🪑').trim() || '🪑',
    color: String(body.color || '#E8EEF9').trim() || '#E8EEF9',
  };
}

function validProduct(p) {
  return p.name && p.category && Number.isFinite(p.price) && p.price >= 0 &&
    Number.isInteger(p.stock) && p.stock >= 0;
}

// GET /api/products?search=sofa&category=Sofas&sort=price_asc
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') filter.category = String(req.query.category);
    if (req.query.search) {
      const rx = { $regex: escapeRegex(String(req.query.search)), $options: 'i' };
      filter.$or = [{ name: rx }, { description: rx }];
    }
    const sort = SORTS[req.query.sort] || SORTS.newest;
    const products = await Product.find(filter).sort(sort);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Could not load products.' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Could not load the product.' });
  }
});

// POST /api/products  (admin)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const data = cleanProduct(req.body);
    if (!validProduct(data)) return res.status(400).json({ message: 'Please fill name, category, price and stock correctly.' });
    res.status(201).json(await Product.create(data));
  } catch (error) {
    res.status(500).json({ message: 'Could not add the product.' });
  }
});

// PUT /api/products/:id  (admin)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const data = cleanProduct(req.body);
    if (!validProduct(data)) return res.status(400).json({ message: 'Please fill name, category, price and stock correctly.' });
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Could not update the product.' });
  }
});

// DELETE /api/products/:id  (admin)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ message: 'Product deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Could not delete the product.' });
  }
});

module.exports = router;
