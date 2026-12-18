// Reviews: anyone can read, logged-in customers can write (one review per product).
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/products/:id/reviews
router.get('/:id/reviews', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    res.json(await Review.find({ product: req.params.id }).sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: 'Could not load reviews.' });
  }
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim().slice(0, 500);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
    }
    if (await Review.findOne({ product: product._id, user: req.user._id })) {
      return res.status(409).json({ message: 'You have already reviewed this product.' });
    }

    const review = await Review.create({
      product: product._id, user: req.user._id, userName: req.user.name, rating, comment,
    });

    // Recalculate the product's average rating.
    const all = await Review.find({ product: product._id });
    const average = all.reduce((sum, r) => sum + r.rating, 0) / all.length;
    await Product.findByIdAndUpdate(product._id, {
      rating: Math.round(average * 10) / 10,
      numReviews: all.length,
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Could not save your review.' });
  }
});

module.exports = router;
