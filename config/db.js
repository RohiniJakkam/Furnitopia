// Connects the app to MongoDB using the address written in the .env file.
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/furnitopia';
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
