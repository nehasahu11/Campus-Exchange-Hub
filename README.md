# 🎓 Campus Exchange Hub

> **Reuse. Share. Save. Learn.**

A smart, full-stack student resource-sharing marketplace where campus students can buy, sell, rent, exchange and donate items with each other — safely, for free, with zero platform fees and no online payment gateway.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.19-000000?logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://mysql.com)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)](https://getbootstrap.com)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Image_Storage-3448C5?logo=cloudinary&logoColor=white)](https://cloudinary.com)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Database Setup](#-database-setup)
- [Running the Project](#-running-the-project)
- [API Reference](#-api-reference)
- [Test Accounts](#-test-accounts)
- [Security](#-security)
- [Deployment](#-deployment)
- [Author](#-author)

---

## 🌟 Overview

Campus Exchange Hub is a full-stack web application built as a Final Year B.Tech CSE project. It solves the real campus problem of students discarding or wasting usable resources by providing a structured, trusted platform to redistribute them within the campus community.

**Core philosophy:**
- 💰 Pay at pickup — no payment gateway, no platform fees, no financial risk
- 🎓 Verified students — campus ID required at registration
- 🔄 4 listing modes in one platform — Sell, Rent, Exchange, Donate
- 🆓 Zero running cost — free tiers of all external services are sufficient

---

## ✨ Features

| Module | Description |
|---|---|
| **Authentication** | JWT register / login / forgot-password with 6-digit OTP via Gmail |
| **User Profile** | Avatar upload (Cloudinary), bio, stats, change password, delete account |
| **Product Listings** | Post with up to 5 images, edit, toggle availability, delete |
| **Browse & Search** | MySQL FULLTEXT search, autocomplete, category + condition + price filters |
| **Wishlist** | Save listings, sort by date/price, animated heart toggle, clear all |
| **Reservations** | Full pickup workflow — request → confirm → complete → cancel |
| **Chat** | Polling-based real-time messaging with product context bar |
| **Reviews & Ratings** | 5-star interactive widget, eligibility gate, edit and delete own reviews |
| **Donations** | Claim flow, donor leaderboard, community giving stats |
| **Dashboard** | Aggregated stats, activity feed, reservation alerts, quick actions |
| **Notifications** | In-app, unread badge, mark read / mark all read |
| **Community Reports** | Report listings or users, status tracking |
| **Transaction History** | Full history with filter tabs, stats summary, detail modal |

---

## 🛠 Tech Stack
Frontend                    Backend                 Database        Cloud / External

──────────────────────────  ──────────────────────  ──────────────  ─────────────────────

HTML5                       Node.js 18+             MySQL 8.0       Cloudinary (images)

CSS3                        Express.js 4.x          13 tables       Gmail SMTP (OTP email)

Bootstrap 5.3               JWT (jsonwebtoken)      Indexed         Vercel (deployment)

Bootstrap Icons 1.11        bcryptjs (hashing)

Vanilla JavaScript          Multer (file uploads)

Google Fonts                Nodemailer (email)

(Inter + Poppins)           express-rate-limit
> **No React. No Vue. No ORM. No Sequelize. No payment gateway.**
> Plain SQL, plain JavaScript, plain HTML — maximum portability, minimum dependencies.
campus-exchange-hub/

│

├── backend/

│   ├── config/

│   │   ├── db.js                    MySQL connection pool

│   │   ├── jwt.js                   Sign and verify JWT tokens

│   │   ├── cloudinary.js            Upload and delete images

│   │   └── nodemailer.js            Send emails via Gmail SMTP

│   │

│   ├── controllers/                 Business logic — 13 files

│   │   ├── authController.js

│   │   ├── userController.js

│   │   ├── productController.js

│   │   ├── searchController.js

│   │   ├── wishlistController.js

│   │   ├── reservationController.js

│   │   ├── chatController.js

│   │   ├── reviewController.js

│   │   ├── donationController.js

│   │   ├── dashboardController.js

│   │   ├── notificationController.js

│   │   ├── reportController.js

│   │   └── transactionController.js
│   │

│   ├── middleware/

│   │   ├── authMiddleware.js         protect + optionalAuth

│   │   ├── uploadMiddleware.js       Multer config for avatar + product images

│   │   ├── errorMiddleware.js        Global error handler + 404

│   │   └── rateLimitMiddleware.js    Auth + API + upload rate limiters

│   │

│   ├── models/                      SQL query functions — 13 files

│   │   ├── userModel.js

│   │   ├── productModel.js

│   │   ├── wishlistModel.js

│   │   ├── reservationModel.js

│   │   ├── chatModel.js

│   │   ├── reviewModel.js

│   │   ├── notificationModel.js

│   │   ├── reportModel.js

│   │   ├── transactionModel.js

│   │   ├── donationModel.js

│   │   └── searchModel.js

│   │
│   ├── routes/                      Express routers — 13 files

│   │   ├── authRoutes.js

│   │   ├── userRoutes.js

│   │   ├── productRoutes.js

│   │   ├── searchRoutes.js

│   │   ├── wishlistRoutes.js

│   │   ├── reservationRoutes.js

│   │   ├── chatRoutes.js

│   │   ├── reviewRoutes.js

│   │   ├── donationRoutes.js

│   │   ├── dashboardRoutes.js

│   │   ├── notificationRoutes.js

│   │   ├── reportRoutes.js

│   │   └── transactionRoutes.js

│   │

│   ├── utils/

│   │   ├── helpers.js               paginate, sanitize, successResponse

│   │   ├── validators.js            isValidEmail, isValidRating, etc.

│   │   └── emailTemplates.js        OTP and confirmation HTML email templates

│   │

│   ├── database/

│   │   ├── schema.sql               CREATE TABLE statements for all 13 tables

│   │   └── seed.sql                 Sample categories, users, and products

│   │
│   ├── .env.example                 Copy this to .env and fill in values

│   ├── package.json

│   └── server.js                    Express application entry point

│

├── frontend/

│   ├── assets/

│   │   └── images/

│   │       ├── logo.svg

│   │       └── placeholder.svg

│   │

│   ├── css/                         7 stylesheet files

│   │   ├── main.css                 Design tokens, reset, navbar, footer, landing

│   │   ├── components.css           Cards, stars, notifications, upload, panels

│   │   ├── auth.css                 Login and register pages

│   │   ├── profile.css              Profile page layout

│   │   ├── products.css             Browse grid, product detail, sell form

│   │   ├── dashboard.css            Student dashboard

│   │   └── chat.css                 Chat module

│   │
│   ├── js/                          16 JavaScript modules

│   │   ├── api.js                   Fetch wrapper + JWT auth helpers

│   │   ├── components.js            Navbar, toast, product card, star renderer

│   │   ├── search.js                Navbar search + search results page

│   │   ├── auth.js                  Register, login, OTP, reset password

│   │   ├── profile.js               Profile tabs, avatar upload, listings

│   │   ├── products.js              Browse grid + sell/edit form

│   │   ├── product-detail.js        Product detail page controller

│   │   ├── wishlist.js              Wishlist page

│   │   ├── reservation.js           Reservations page

│   │   ├── chat.js                  Real-time chat module

│   │   ├── reviews.js               Star rating widget + reviews section

│   │   ├── donations.js             Donation claim flow + history

│   │   ├── dashboard.js             Dashboard page

│   │   ├── notifications.js         Notifications page

│   │   ├── reports.js               Community reporting page

│   │   └── transactions.js          Transaction history page

│   │
│   │

│   └── index.html                   Landing page

│

├── vercel.json                      Vercel deployment configuration

├── .gitignore

├── README.md                        This file

├── DEPLOYMENT.md                    Vercel step-by-step deployment guide

└── TESTING.md                       100+ test case checklist


---

## 📁 Project Structure


---

## 📦 Prerequisites

Make sure the following are installed before you begin:

| Tool | Minimum Version | Download |
|---|---|---|
| **Node.js** | 18.0.0 | https://nodejs.org |
| **npm** | 9.0.0 (comes with Node.js) | — |
| **MySQL** | 8.0 | https://dev.mysql.com/downloads/mysql |
| **Git** | Any | https://git-scm.com |

You also need **free accounts** on:

| Service | Why | Sign Up |
|---|---|---|
| **Cloudinary** | Stores product images and user avatars | https://cloudinary.com/users/register/free |
| **Gmail** | Sends OTP emails for forgot-password flow | https://accounts.google.com |

---

## 🚀 Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/nehasahu11/campus-exchange-hub.git

# 2. Enter the project folder
cd campus-exchange-hub

# 3. Install backend dependencies
cd backend
npm install

# 4. Create your environment file
cp .env.example .env
# Open .env and fill in your values — see Environment Variables section

# 5. Set up the database
mysql -u root -p campus_exchange_hub < database/schema.sql
mysql -u root -p campus_exchange_hub < database/seed.sql

# 6. Start the development server
npm run dev

# 7. Open in browser
# http://localhost:5000
```

---

## 🔑 Environment Variables

Copy `backend/.env.example` to `backend/.env` then fill in every value:

```env
# ─── Server ────────────────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ─── MySQL ─────────────────────────────────────────────────────────────────
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campus_exchange_hub

# ─── JWT ───────────────────────────────────────────────────────────────────
# Generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=paste_a_long_random_string_of_at_least_32_characters_here
JWT_EXPIRES_IN=7d

# ─── Cloudinary ────────────────────────────────────────────────────────────
# Get from: https://cloudinary.com → Dashboard
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# ─── Gmail SMTP ────────────────────────────────────────────────────────────
# Use a Gmail App Password — NOT your regular Gmail password
# How to get one: Google Account → Security → 2-Step Verification → App Passwords
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_app_password_no_spaces
SMTP_FROM_NAME=Campus Exchange Hub
SMTP_FROM_EMAIL=your_gmail@gmail.com

# ─── Frontend URL (used inside email links) ─────────────────────────────────
FRONTEND_URL=http://localhost:5000
```

### Generating the JWT Secret

Run this once in any terminal:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the output and paste it as `JWT_SECRET`.

### Getting Cloudinary Credentials

1. Sign up at https://cloudinary.com (free)
2. Go to the Dashboard
3. Copy **Cloud Name**, **API Key**, and **API Secret**

### Getting Gmail App Password

1. Go to https://myaccount.google.com
2. Click **Security**
3. Enable **2-Step Verification** if not already on
4. Search **"App passwords"** in the search bar
5. Select **Mail** as the app, click **Generate**
6. Copy the 16-character password and remove the spaces
7. Paste it as `SMTP_PASS`

---

## 🗄 Database Setup

### Create the database

```bash
mysql -u root -p -e "CREATE DATABASE campus_exchange_hub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### Run the schema (creates all 13 tables)

```bash
# Run from the campus-exchange-hub/ root folder
mysql -u root -p campus_exchange_hub < backend/database/schema.sql
```

### Load sample data (recommended)

```bash
mysql -u root -p campus_exchange_hub < backend/database/seed.sql
```

This creates:
- 10 product categories (Books, Electronics, Clothing, etc.)
- 3 test student accounts
- 8 sample product listings across different types

### Verify

```bash
mysql -u root -p campus_exchange_hub -e "SHOW TABLES;"
```

Expected output — 13 tables:

categories        conversations     messages

notifications     password_resets   product_images

products          reports           reservations

reviews           transactions      users

wishlist

---

## ▶️ Running the Project

### Development (auto-restart on file change)

```bash
cd backend
npm run dev
```

### Production

```bash
cd backend
npm start
```

### Successful startup message

🚀 Campus Exchange Hub is running

Local:       http://localhost:5000

Frontend:    /your/path/campus-exchange-hub/frontend

Environment: development
✅ MySQL connected successfully


### Key URLs

| URL | Page |
|---|---|
| http://localhost:5000 | Landing page |
| http://localhost:5000/pages/register.html | Create account |
| http://localhost:5000/pages/login.html | Log in |
| http://localhost:5000/pages/products.html | Browse listings |
| http://localhost:5000/pages/dashboard.html | Student dashboard |
| http://localhost:5000/pages/sell.html | Post a listing |
| http://localhost:5000/api/health | API health check |

---

## 🔐 Test Accounts

After running `seed.sql` you can log in immediately with:

| Name | Email | Password |
|---|---|---|
| Arjun Mehta | arjun@example.com | Test@1234 |
| Priya Sharma | priya@example.com | Test@1234 |
| Rohan Verma | rohan@example.com | Test@1234 |

> **Tip:** Open one account in a normal browser tab and another in an Incognito window to test chat, reservations, and buyer-seller interactions between two users.

---

## 📡 API Reference

Base URL: `http://localhost:5000/api`

### Authentication `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | Public | Create a new student account |
| POST | `/login` | Public | Log in, returns JWT token |
| POST | `/forgot-password` | Public | Send 6-digit OTP to email |
| POST | `/verify-otp` | Public | Verify the OTP code |
| POST | `/reset-password` | Public | Set new password after OTP |
| GET | `/me` | Protected | Get current user info |
| POST | `/change-password` | Protected | Change password (requires current) |

### Users `/api/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/profile` | Protected | Get own profile |
| PUT | `/profile` | Protected | Update name, college, bio, phone |
| POST | `/avatar` | Protected | Upload avatar image |
| DELETE | `/avatar` | Protected | Remove avatar |
| DELETE | `/account` | Protected | Deactivate account |
| GET | `/:id/public` | Public | View another user's profile |
| GET | `/wishlist-ids` | Protected | Get array of saved product IDs |

### Products `/api/products`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/categories` | Public | All product categories |
| GET | `/` | Optional | Browse with filters |
| GET | `/my` | Protected | My own listings |
| GET | `/:id` | Optional | Single product detail |
| POST | `/` | Protected | Create listing with images |
| PUT | `/:id` | Protected | Edit listing |
| PATCH | `/:id/availability` | Protected | Toggle available / unavailable |
| DELETE | `/:id` | Protected | Delete listing |
| DELETE | `/:id/images/:imageId` | Protected | Remove one image |
| PATCH | `/:id/images/:imageId/primary` | Protected | Set primary / cover image |

### Search `/api/search`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Optional | Full-text search with filters |
| GET | `/suggestions` | Public | Autocomplete suggestions |
| GET | `/popular` | Public | Popular search terms |
| GET | `/categories` | Public | Categories with product counts |

### Wishlist `/api/wishlist`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Protected | All saved items |
| GET | `/count` | Protected | Item count for navbar badge |
| GET | `/ids` | Protected | Array of saved product IDs |
| POST | `/` | Protected | Add item to wishlist |
| POST | `/toggle` | Protected | Add if absent, remove if present |
| DELETE | `/:productId` | Protected | Remove one item |
| DELETE | `/` | Protected | Clear entire wishlist |

### Reservations `/api/reservations`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | Protected | Create reservation request |
| GET | `/buyer` | Protected | My reservations as buyer |
| GET | `/seller` | Protected | My reservations as seller |
| GET | `/stats` | Protected | Counts by status for dashboard |
| GET | `/:id` | Protected | Single reservation detail |
| PATCH | `/:id/confirm` | Protected | Seller confirms pickup |
| PATCH | `/:id/complete` | Protected | Seller marks completed |
| PATCH | `/:id/cancel` | Protected | Buyer or seller cancels |
| PATCH | `/:id/pickup` | Protected | Seller updates pickup details |

### Chat `/api/chat`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/conversations` | Protected | All conversations |
| POST | `/start` | Protected | Start or find a conversation |
| GET | `/conversations/:id` | Protected | Messages in a conversation |
| PATCH | `/conversations/:id/read` | Protected | Mark all messages as read |
| POST | `/send` | Protected | Send a message |
| GET | `/conversations/:id/poll` | Protected | New messages since last ID |
| GET | `/conversations/:id/messages` | Protected | Load older messages |
| GET | `/unread` | Protected | Total unread message count |

### Reviews `/api/reviews`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/:productId` | Optional | Reviews for a product |
| GET | `/seller/:sellerId` | Public | Reviews about a seller |
| GET | `/my` | Protected | Reviews I have written |
| GET | `/check/:productId` | Protected | Can I review this product? |
| POST | `/` | Protected | Submit review (eligibility gated) |
| PUT | `/:id` | Protected | Edit my review |
| DELETE | `/:id` | Protected | Delete my review |

### Donations `/api/donations`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Optional | Browse available donations |
| GET | `/top-donors` | Public | Community leaderboard |
| GET | `/given` | Protected | Items I have donated |
| GET | `/received` | Protected | Items I have claimed |
| GET | `/stats` | Protected | My donation statistics |
| GET | `/check/:productId` | Protected | My claim status on a product |
| POST | `/claim` | Protected | Claim a donation item |

### Dashboard `/api/dashboard`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Protected | Full dashboard data (16 parallel queries) |
| GET | `/quick-stats` | Protected | Lightweight badge count refresh |

### Notifications `/api/notifications`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Protected | All notifications |
| GET | `/count` | Protected | Unread count for badge |
| PATCH | `/read-all` | Protected | Mark all notifications as read |
| PATCH | `/:id/read` | Protected | Mark one notification as read |
| DELETE | `/old` | Protected | Delete notifications older than 30 days |

### Reports `/api/reports`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | Protected | Submit a community report |
| GET | `/my` | Protected | My submitted reports |

### Transactions `/api/transactions`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/stats` | Protected | Aggregated earnings and spending |
| GET | `/` | Protected | Paginated transaction history |
| GET | `/:id` | Protected | Single transaction detail |

---

## 🔒 Security

- Passwords hashed with **bcryptjs** (10 salt rounds — never stored in plain text)
- JWT tokens signed with a **minimum 32-character secret**, expire after 7 days
- **Rate limiting:** 20 requests / 15 min on auth routes, 120 requests / min globally
- All SQL queries use **parameterized placeholders** — zero string concatenation, zero SQL injection risk
- **OTPs** are single-use and expire after 15 minutes
- Cloudinary validates file type (JPG / PNG / WebP only) and size (max 5 MB per file)
- Security headers on every response: `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`
- Chat message content is HTML-entity encoded before storage to prevent XSS
- Self-reservation, self-review, and self-report are all rejected at controller level
- Duplicate claim and duplicate report prevention at both controller and database level

---

## 🚨 Troubleshooting

### MySQL connection error

Check your `.env` values and make sure MySQL is running:

```bash
# macOS
brew services start mysql

# Linux
sudo systemctl start mysql

# Windows
net start mysql
```

### Port 5000 already in use

Change the port in `.env`:

```env
PORT=3000
```

Then access the app at `http://localhost:3000`

### Image upload not working

Cloudinary credentials are wrong. Copy the exact values from your Cloudinary Dashboard and restart the server after updating `.env`.

### OTP email not sending

Use an **App Password**, not your regular Gmail password. Make sure 2-Step Verification is enabled on your Google account.

### `FATAL: JWT_SECRET must be at least 32 characters`

Run the generator command and paste the output into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `nodemon` command not found

```bash
npm install -g nodemon
```

Or use `npm start` instead of `npm run dev`.

---

## ☁️ Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the complete Vercel deployment guide including remote MySQL setup with PlanetScale, Railway, or Aiven.

**Quick deploy:**

```bash
npm install -g vercel
vercel login
vercel --prod
```

The `vercel.json` in the project root handles routing all requests through Express.

---

## 🧪 Testing

See **[TESTING.md](./TESTING.md)** for a 100+ item checklist covering all 14 feature modules.

---

## 📄 License

MIT License — free to use, modify, and distribute with attribution.

---

## 👩‍💻 Author

**Neha Sahu**
Final Year B.Tech Computer Science Engineering
GitHub: [@nehasahu11](https://github.com/nehasahu11)

---

<div align="center">

Made with ❤️ for students, by a student.

**Campus Exchange Hub — Reuse. Share. Save. Learn.**

</div>
