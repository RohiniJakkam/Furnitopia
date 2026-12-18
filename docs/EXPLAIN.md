# How to explain Furnitopia

## 1. One-line summary
"Furnitopia is an online furniture store where customers browse, review and buy furniture and earn reward points, and an admin manages the products."

## 2. Architecture (draw this)
Browser (HTML/CSS/JS)  →  Express REST API (Node.js)  →  MongoDB
- The browser pages call the API with `fetch`.
- Express routes handle the logic; Mongoose models define the data.
- MongoDB stores users, products, reviews and orders.

## 3. Data (4 collections)
- **User**: name, email, hashed password, role (user/admin), reward points
- **Product**: name, category, price, stock, description, average rating, review count
- **Review**: user, product, rating 1–5, comment (one per user per product)
- **Order**: user, items (name, price, qty), subtotal, points used, amount paid, points earned

## 4. Key features and how they work
- **Authentication**: passwords hashed with bcrypt (never stored plain). Login returns a JWT; the browser keeps it and sends it with each request. `protect` middleware verifies it; `adminOnly` checks the role.
- **Product management**: only admins can add, edit, delete (admin.html). Everyone can browse, search, filter by category and sort by price.
- **Cart**: stored in the browser (localStorage). At checkout the server ignores the browser's prices and reads real prices and stock from the database, so prices cannot be tampered with.
- **Stock safety**: stock is reduced with one atomic MongoDB update (`stock >= qty` then decrement). If two people buy the last item, only one succeeds.
- **Rewards**: 100 points on signup; 5% of amount paid is earned; 1 point = ₹1; max 50% of order payable by points.
- **Reviews**: one review per user per product; the product's average rating is recalculated after each review.
- **Security basics**: password hashing, JWT, admin-only routes, search text escaped (no regex injection), review text escaped on the page (no XSS).
- **Responsive UI**: CSS grid that collapses to one column on phones.

## 5. Live demo script (3–4 minutes)
1. Home page: search "sofa", filter by category, sort by price.
2. Register a new user → show 100 points in the account page.
3. Open a product, add to cart, change quantity.
4. Cart: use some reward points, place order → show points earned and order history.
5. Open the product and write a review → rating updates.
6. Log in as admin → add a product, edit its stock, delete it.

## 6. Likely questions
- **Why JWT?** Stateless; server needs no session storage.
- **Why MongoDB?** Flexible documents; products and orders map naturally to JSON.
- **How are passwords protected?** bcrypt hash with salt.
- **What if two users buy the last item?** Atomic conditional update; second gets "out of stock".
- **Can a user change the price in the cart?** No, the server recalculates from the database.
- **What would you add next?** Payment gateway, image upload, order status tracking, email, pagination.

## 7. Be honest
Say what you built and can explain. Icons are emoji, there is no real payment gateway (checkout is simulated).
