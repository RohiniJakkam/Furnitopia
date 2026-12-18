// A furniture item for sale.
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true }, // e.g. Sofas, Beds, Chairs
    price: { type: Number, required: true, min: 0 },        // in rupees
    description: { type: String, default: '', maxlength: 1000 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    icon: { type: String, default: '🪑' },                   // emoji shown instead of a photo
    color: { type: String, default: '#E8EEF9' },             // card background colour
    rating: { type: Number, default: 0 },                    // average of all reviews
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
