// A finished purchase. Product name and price are copied in, so old orders never change
// even if the product is edited or deleted later.
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        qty: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    pointsUsed: { type: Number, default: 0 },
    total: { type: Number, required: true },
    pointsEarned: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
