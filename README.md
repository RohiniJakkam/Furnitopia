# Furnitopia – Furniture E-commerce Website

Full-stack e-commerce site: **HTML, CSS, JavaScript, Node.js, Express.js, MongoDB (Mongoose)**.
Features: user authentication (JWT), product management (admin), REST APIs, reward points, reviews and ratings, responsive UI.

## Run it
1. Install Node 18+ and MongoDB (local Community Server) **or** create a free MongoDB Atlas cluster.
2. In this folder:
   ```
   npm install
   copy .env.example .env      (Windows)   |   cp .env.example .env   (Mac/Linux)
   ```
   Edit `.env`: set `JWT_SECRET` to any long random text. For Atlas, paste your connection string into `MONGO_URI`.
3. Load sample data: `npm run seed`
4. Start: `npm start`  → open http://localhost:3000

Demo logins (created by the seed):
- Admin: `admin@furnitopia.com` / `Admin@123`
- Customer: `demo@furnitopia.com` / `Demo@123` (500 reward points)

`npm test` runs 6 API tests (no database needed – uses an in-memory stand-in).

## Folder map
| Path | What it does |
|---|---|
| `server.js` | Starts the app: loads .env, connects to MongoDB, listens on the port |
| `app.js` | Builds the Express app, mounts routes, serves `public/` |
| `models/` | MongoDB schemas: User, Product, Review, Order |
| `routes/` | REST API: auth, products, reviews, orders |
| `middleware/auth.js` | `protect` (must be logged in) and `adminOnly` |
| `public/` | Front end pages, CSS, JS |
| `seed.js` | Fills the database with products and demo users |
| `docs/EXPLAIN.md` | How to present and explain the project |

## REST API
| Method & URL | Access | Purpose |
|---|---|---|
| POST `/api/auth/register` | public | Create account (gets 100 welcome points) |
| POST `/api/auth/login` | public | Returns JWT token |
| GET `/api/auth/me` | user | Current user and points |
| GET `/api/products?search=&category=&sort=` | public | List / search / filter / sort |
| GET `/api/products/:id` | public | One product |
| POST / PUT / DELETE `/api/products` | admin | Manage products |
| GET / POST `/api/reviews/:productId` | read public, post user | Reviews and rating |
| POST `/api/orders` | user | Checkout |
| GET `/api/orders/mine` | user | Order history |

Send the token as header `Authorization: Bearer <token>`.

Reward rules: 100 points on signup, earn 5% of amount paid, 1 point = ₹1, you can redeem at most 50% of an order.
