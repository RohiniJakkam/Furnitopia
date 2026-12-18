// Checkout and order history. Prices ALWAYS come from the database, never from the browser.
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const POINTS_EARN_RATE = 0.05;  // earn 5% of the amount paid, as points
const MAX_REDEEM_SHARE = 0.5;   // points can pay for at most half of the order

// POST /api/orders   body: { items: [{ productId, qty }], usePoints: 0 }
router.post('/', protect, async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
    if (rawItems.length === 0) return res.status(400).json({ message: 'Your cart is empty.' });

    // 1. Check every item and work out the real prices.
    const lines = [];
    for (const raw of rawItems) {
      const qty = Number(raw.qty);
      if (!mongoose.isValidObjectId(raw.productId) || !Number.isInteger(qty) || qty < 1 || qty > 20) {
        return res.status(400).json({ message: 'Invalid item in cart.' });
      }
      const product = await Product.findById(raw.productId);
      if (!product) return res.status(404).json({ message: 'A product in your cart no longer exists.' });
      if (product.stock < qty) {
        return res.status(409).json({ message: `Only ${product.stock} left of "${product.name}".` });
      }
      lines.push({ product, qty });
    }

    const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);

    // 2. Reward points: 1 point = Rs. 1 off, at most half the order.
    let pointsUsed = Math.floor(Number(req.body.usePoints) || 0);
    pointsUsed = Math.max(0, Math.min(pointsUsed, req.user.rewardPoints, Math.floor(subtotal * MAX_REDEEM_SHARE)));
    const total = subtotal - pointsUsed;
    const pointsEarned = Math.floor(total * POINTS_EARN_RATE);

    // 3. Reduce stock. Each update only succeeds if enough stock is still there
    //    (two people buying the last sofa at once cannot both win).
    const reduced = [];
    for (const l of lines) {
      const updated = await Product.findOneAndUpdate(
        { _id: l.product._id, stock: { $gte: l.qty } },
        { $inc: { stock: -l.qty } }
      );
      if (!updated) {
        for (const r of reduced) await Product.findByIdAndUpdate(r.product._id, { $inc: { stock: r.qty } }); // undo
        return res.status(409).json({ message: `"${l.product.name}" just went out of stock.` });
      }
      reduced.push(l);
    }

    // 4. Save the order and update the customer's points.
    const order = await Order.create({
      user: req.user._id,
      items: lines.map((l) => ({ product: l.product._id, name: l.product.name, price: l.product.price, qty: l.qty })),
      subtotal, pointsUsed, total, pointsEarned,
    });
    const user = await User.findByIdAndUpdate(
      req.user._id, { $inc: { rewardPoints: pointsEarned - pointsUsed } }, { new: true }
    );

    res.status(201).json({ order, rewardPoints: user.rewardPoints });
  } catch (error) {
    res.status(500).json({ message: 'Could not place the order.' });
  }
});

// GET /api/orders/mine
router.get('/mine', protect, async (req, res) => {
  try {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: 'Could not load your orders.' });
  }
});

module.exports = router;
