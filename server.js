// Starts everything: reads .env, connects to MongoDB, then starts the web server.
require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env first.');
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Furnitopia running at http://localhost:${PORT}`)))
  .catch((error) => {
    console.error('Could not connect to MongoDB:', error.message);
    console.error('Is MongoDB running? Check MONGO_URI in your .env file.');
    process.exit(1);
  });
