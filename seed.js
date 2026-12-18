// Fills the database with demo data. Run once:  npm run seed
// WARNING: it deletes existing users, products, reviews and orders first.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Review = require('./models/Review');
const Order = require('./models/Order');

const products = [
  { name: 'Cloud Comfort 3-Seater Sofa', category: 'Sofas', price: 32999, stock: 8, icon: '🛋️', color: '#E4ECFB', description: 'Soft three-seater sofa with a solid wood frame and washable fabric cover.' },
  { name: 'Nordic Corner Sofa', category: 'Sofas', price: 45999, stock: 4, icon: '🛋️', color: '#DDE8F7', description: 'L-shaped corner sofa that seats five. Deep cushions, easy to clean.' },
  { name: 'Oakwood King Bed', category: 'Beds', price: 38999, stock: 6, icon: '🛏️', color: '#F6EBDD', description: 'King-size bed in solid oak with a padded headboard.' },
  { name: 'Compact Storage Bed', category: 'Beds', price: 24999, stock: 10, icon: '🛏️', color: '#F3E7D6', description: 'Queen bed with four large drawers underneath. Ideal for small rooms.' },
  { name: 'Ergo Office Chair', category: 'Chairs', price: 8999, stock: 25, icon: '🪑', color: '#E6F4EC', description: 'Adjustable office chair with lumbar support and breathable mesh back.' },
  { name: 'Classic Dining Chair (Set of 2)', category: 'Chairs', price: 6499, stock: 30, icon: '🪑', color: '#E2F1E8', description: 'Two sturdy wooden dining chairs with cushioned seats.' },
  { name: 'Teak Dining Table 6-Seater', category: 'Tables', price: 27999, stock: 5, icon: '🍽️', color: '#F8EFE2', description: 'Six-seater dining table in polished teak wood.' },
  { name: 'Minimal Study Desk', category: 'Tables', price: 11999, stock: 14, icon: '🖥️', color: '#EDEAF8', description: 'Clean study desk with a cable hole and one drawer.' },
  { name: 'Round Coffee Table', category: 'Tables', price: 5999, stock: 18, icon: '☕', color: '#FBEFE4', description: 'Round coffee table with a marble-look top and metal legs.' },
  { name: 'Slim Bookshelf 5-Tier', category: 'Storage', price: 7499, stock: 16, icon: '📚', color: '#E8F0F8', description: 'Five-tier bookshelf that fits in narrow spaces.' },
  { name: '3-Door Wardrobe', category: 'Storage', price: 29999, stock: 3, icon: '🚪', color: '#F1E9E4', description: 'Spacious three-door wardrobe with a mirror and two inner drawers.' },
  { name: 'TV Unit with Cabinets', category: 'Storage', price: 13999, stock: 9, icon: '📺', color: '#E9EEF5', description: 'Wall-friendly TV unit with open shelves and closed cabinets.' },
];

async function run() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Review.deleteMany({}), Order.deleteMany({})]);

  await User.create({ name: 'Admin', email: 'admin@furnitopia.com', passwordHash: await bcrypt.hash('Admin@123', 10), role: 'admin' });
  await User.create({ name: 'Demo Customer', email: 'demo@furnitopia.com', passwordHash: await bcrypt.hash('Demo@123', 10), rewardPoints: 500 });
  await Product.insertMany(products);

  console.log('Seeded: 2 users, ' + products.length + ' products.');
  console.log('Admin    -> admin@furnitopia.com / Admin@123');
  console.log('Customer -> demo@furnitopia.com  / Demo@123');
  process.exit(0);
}

run().catch((error) => { console.error(error); process.exit(1); });
