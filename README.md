# 🎓 Campus Exchange Hub

> **Reuse. Share. Save. Learn.**

A smart, full-stack student resource-sharing marketplace where campus students can
buy, sell, rent, exchange and donate items with each other — safely, for free,
with zero platform fees and no online payment gateway.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.19-000000?logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://mysql.com)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)](https://getbootstrap.com)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Image_Storage-3448C5)](https://cloudinary.com)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Project](#running-the-project)
- [Test Accounts](#test-accounts)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Author](#author)

---

## 🌟 Overview

Campus Exchange Hub is a full-stack web application built as a Final Year B.Tech
CSE project. It solves the real campus problem of students discarding or wasting
usable resources by providing a structured, trusted platform to redistribute them
within the campus community.

**Key philosophy:**
- 💰 Pay at pickup — no payment gateway, no fees, no financial risk
- 🎓 Verified students — campus ID required on registration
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
| **Wishlist** | Save listings, animated heart toggle, clear all |
| **Reservations** | Full pickup workflow — request → confirm → complete → cancel |
| **Chat** | Polling-based real-time messaging with product context bar |
| **Reviews & Ratings** | 5-star interactive widget, eligibility gate, edit and delete |
| **Donations** | Claim flow, donor leaderboard, community giving stats |
| **Dashboard** | Aggregated stats, activity feed, reservation alerts, quick actions |
| **Notifications** | In-app, unread badge, mark read / mark all read |
| **Community Reports** | Report listings or users, status tracking |
| **Transaction History** | Full history with filter tabs and stats summary |

---

## 🛠 Tech Stack

Frontend                    Backend                 Database        Cloud

──────────────────────────  ──────────────────────  ──────────────  ─────────────────────

HTML5                       Node.js 18+             MySQL 8.0       Cloudinary (images)

CSS3                        Express.js 4.x          13 tables       Gmail SMTP (OTP email)

Bootstrap 5.3               JWT (jsonwebtoken)      Indexed

Bootstrap Icons 1.11        bcryptjs (hashing)

Vanilla JavaScript          Multer (file uploads)

Google Fonts                Nodemailer (email)

(Inter + Poppins)           express-rate-limit

> **No React. No Vue. No ORM. No payment gateway.**
> Plain SQL, plain JavaScript, plain HTML.

---

## 📁 Project Structure

campus-exchange-hub/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   ├── jwt.js
│   │   ├── cloudinary.js
│   │   └── nodemailer.js
│   ├── controllers/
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
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── rateLimitMiddleware.js
│   ├── models/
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
│   ├── routes/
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
│   ├── utils/
│   │   ├── helpers.js
│   │   ├── validators.js
│   │   └── emailTemplates.js
│   ├── database/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── assets/images/
│   │   ├── logo.svg
│   │   └── placeholder.svg
│   ├── css/
│   │   ├── main.css
│   │   ├── components.css
│   │   ├── auth.css
│   │   ├── profile.css
│   │   ├── products.css
│   │   ├── dashboard.css
│   │   └── chat.css
│   ├── js/
│   │   ├── api.js
│   │   ├── components.js
│   │   ├── search.js
│   │   ├── auth.js
│   │   ├── profile.js
│   │   ├── products.js
│   │   ├── product-detail.js
│   │   ├── wishlist.js
│   │   ├── reservation.js
│   │   ├── chat.js
│   │   ├── reviews.js
│   │   ├── donations.js
│   │   ├── dashboard.js
│   │   ├── notifications.js
│   │   ├── reports.js
│   │   └── transactions.js
│   ├── pages/
│   │   ├── login.html
│   │   ├── register.html
│   │   ├── forgot-password.html
│   │   ├── reset-password.html
│   │   ├── profile.html
│   │   ├── products.html
│   │   ├── product-detail.html
│   │   ├── sell.html
│   │   ├── edit-product.html
│   │   ├── search.html
│   │   ├── wishlist.html
│   │   ├── reservations.html
│   │   ├── chat.html
│   │   ├── dashboard.html
│   │   ├── notifications.html
│   │   ├── reports.html
│   │   └── transactions.html
│   └── index.html
├── vercel.json
└── .gitignore

---

## 📦 Prerequisites

| Tool | Minimum Version | Download |
|---|---|---|
| **Node.js** | 18.0.0 | https://nodejs.org |
| **npm** | 9.0.0 (comes with Node.js) | — |
| **MySQL** | 8.0 | https://dev.mysql.com/downloads/mysql |
| **Git** | Any | https://git-scm.com |

**Free accounts needed:**

| Service | Purpose | Sign Up |
|---|---|---|
| **Cloudinary** | Stores product images and avatars | https://cloudinary.com/users/register/free |
| **Gmail** | Sends OTP emails for forgot-password | https://accounts.google.com |

---

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/nehasahu11/campus-exchange-hub.git
cd campus-exchange-hub

# 2. Install backend dependencies
cd backend
npm install

# 3. Create your environment file
copy .env.example .env

# 4. Generate a JWT secret and paste into .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 5. Create the database
mysql -u root -p -e "CREATE DATABASE campus_exchange_hub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 6. Run the schema
mysql -u root -p campus_exchange_hub < database/schema.sql

# 7. Load sample data
mysql -u root -p campus_exchange_hub < database/seed.sql

# 8. Start the server
npm run dev

# 9. Open in browser
# http://localhost:5000
```

---

## 🔑 Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in every value:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campus_exchange_hub

JWT_SECRET=paste_a_long_random_string_here
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_app_password
SMTP_FROM_NAME=Campus Exchange Hub
SMTP_FROM_EMAIL=your_gmail@gmail.com

FRONTEND_URL=http://localhost:5000
```

**Generate JWT Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Cloudinary credentials:** Log in at cloudinary.com → Dashboard → copy Cloud Name, API Key, API Secret.

**Gmail App Password:**
1. Google Account → Security → 2-Step Verification (turn ON)
2. Search "App passwords" → Select Mail → Generate
3. Copy the 16-character code (remove spaces) → paste as `SMTP_PASS`

---

## 🗄 Database Setup

```bash
# Create the database
mysql -u root -p -e "CREATE DATABASE campus_exchange_hub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run schema (creates all 13 tables)
mysql -u root -p campus_exchange_hub < backend/database/schema.sql

# Load sample data (optional but recommended)
mysql -u root -p campus_exchange_hub < backend/database/seed.sql

# Verify tables were created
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

```bash
# Navigate to backend folder
cd backend

# Development mode (auto-restart on file changes)
npm run dev

# Production mode
npm start
```

**Successful startup:**
🚀 Campus Exchange Hub is running

Local:       http://localhost:5000

Environment: development
✅ MySQL connected successfully

**Key URLs:**

| URL | Page |
|---|---|
| http://localhost:5000 | Landing page |
| http://localhost:5000/pages/register.html | Create account |
| http://localhost:5000/pages/login.html | Log in |
| http://localhost:5000/pages/products.html | Browse listings |
| http://localhost:5000/pages/dashboard.html | Dashboard |
| http://localhost:5000/pages/sell.html | Post a listing |
| http://localhost:5000/api/health | API health check |

---

## 🔐 Test Accounts

After running `seed.sql` you can log in immediately:

| Name | Email | Password |
|---|---|---|
| Arjun Mehta | arjun@example.com | Test@1234 |
| Priya Sharma | priya@example.com | Test@1234 |
| Rohan Verma | rohan@example.com | Test@1234 |

> **Tip:** Open one account in Chrome and another in Incognito to test
> chat, reservations, and buyer-seller interactions between two users.

---

## 📡 API Reference

Base URL: `http://localhost:5000/api`

| Prefix | Key Routes |
|---|---|
| `/api/auth` | register, login, forgot-password, verify-otp, reset-password, me, change-password |
| `/api/users` | profile (GET/PUT), avatar (POST/DELETE), account (DELETE), /:id/public |
| `/api/products` | categories, my, / (GET/POST), /:id (GET/PUT/DELETE), availability, images |
| `/api/search` | /, suggestions, popular, categories |
| `/api/wishlist` | / (GET/POST/DELETE), count, ids, toggle, /:productId |
| `/api/reservations` | buyer, seller, stats, /:id, / (POST), confirm, complete, cancel, pickup |
| `/api/chat` | conversations, start, /:id, /:id/read, send, /:id/poll, unread |
| `/api/reviews` | /:productId, seller/:id, my, check/:id, / (POST), /:id (PUT/DELETE) |
| `/api/donations` | /, top-donors, given, received, stats, check/:id, claim |
| `/api/dashboard` | /, quick-stats |
| `/api/notifications` | /, count, read-all, /:id/read, old (DELETE) |
| `/api/reports` | / (POST), my |
| `/api/transactions` | stats, /, /:id |

---

## 🚨 Troubleshooting

**MySQL connection refused:**
```bash
# Windows
net start mysql

# macOS
brew services start mysql

# Linux
sudo systemctl start mysql
```

**`FATAL: JWT_SECRET must be at least 32 characters`:**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Paste the output as `JWT_SECRET` in `.env` and restart the server.

**Port 5000 already in use:**
Change `PORT=3000` in `.env` then open `http://localhost:3000`.

**Image upload not working:**
Cloudinary credentials are wrong. Go to cloudinary.com/console, copy the exact values and restart.

**OTP email not arriving:**
Use a Gmail App Password (16 characters, no spaces), not your regular Gmail password.

**`nodemon` command not found:**
```bash
npm install -g nodemon
```
Or use `npm start` instead of `npm run dev`.

---

## 🔒 Security

- Passwords hashed with bcryptjs (10 salt rounds)
- JWT tokens expire after 7 days
- Rate limiting: 20 requests/15 min on auth, 120 requests/min globally
- All SQL uses parameterized queries — zero SQL injection risk
- OTPs are single-use and expire after 15 minutes
- Security headers on every response

---

## 👩‍💻 Author

**Neha Sahu**
GitHub: [@nehasahu11](https://github.com/nehasahu11)

---

## 📄 License

MIT License — free to use, modify and distribute with attribution.

---

<div align="center">

**Campus Exchange Hub — Reuse. Share. Save. Learn.**

</div>