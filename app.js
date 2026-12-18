// Builds the Express app (kept separate from server.js so it can be tested).
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // serves the website files

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/reviews')); // /api/products/:id/reviews
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));

module.exports = app;
