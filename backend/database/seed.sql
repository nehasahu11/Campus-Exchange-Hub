-- ═══════════════════════════════════════════════════════════════
-- Campus Exchange Hub — Seed Data
-- Run AFTER schema.sql
-- Provides initial categories and test data for development
-- ═══════════════════════════════════════════════════════════════

USE campus_exchange_hub;

-- ─────────────────────────────────────────────────────────────
-- SEED: categories
-- ─────────────────────────────────────────────────────────────
INSERT INTO categories (name, icon, slug) VALUES
  ('Books & Study Materials',  'bi-book',              'books-study-materials'),
  ('Electronics',              'bi-laptop',            'electronics'),
  ('Clothing & Accessories',   'bi-bag',               'clothing-accessories'),
  ('Furniture',                'bi-house',             'furniture'),
  ('Sports & Fitness',         'bi-bicycle',           'sports-fitness'),
  ('Stationery',               'bi-pencil',            'stationery'),
  ('Musical Instruments',      'bi-music-note-beamed', 'musical-instruments'),
  ('Lab Equipment',            'bi-eyedropper',        'lab-equipment'),
  ('Art Supplies',             'bi-palette',           'art-supplies'),
  ('Hostel Essentials',        'bi-box-seam',          'hostel-essentials');


-- ─────────────────────────────────────────────────────────────
-- SEED: users
-- Passwords below are all bcrypt hashes of "Test@1234"
-- Use these accounts to log in during development
-- ─────────────────────────────────────────────────────────────
INSERT INTO users (name, email, student_id, college, password_hash, phone, bio) VALUES
  (
    'Arjun Mehta',
    'arjun@example.com',
    'STU2024001',
    'Delhi Technological University',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh4i',
    '9876543210',
    'Final year CSE student. Selling old textbooks and electronics.'
  ),
  (
    'Priya Sharma',
    'priya@example.com',
    'STU2024002',
    'Delhi Technological University',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh4i',
    '9876543211',
    'Second year student. Looking for affordable study materials.'
  ),
  (
    'Rohan Verma',
    'rohan@example.com',
    'STU2024003',
    'Jawaharlal Nehru University',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh4i',
    '9876543212',
    'Loves music and renting out instruments between semesters.'
  );


-- ─────────────────────────────────────────────────────────────
-- SEED: products
-- ─────────────────────────────────────────────────────────────
INSERT INTO products
  (seller_id, category_id, title, description, price, listing_type, condition_type, is_available, location)
VALUES
  (
    1, 1,
    'Engineering Mathematics by R.K. Jain',
    'Complete textbook for B.Tech 1st and 2nd year. All chapters intact. Minor pencil marks on a few pages only. Very helpful for exams.',
    180.00, 'sell', 'good', 1, 'DTU Campus, Gate 2'
  ),
  (
    1, 2,
    'HP Laptop 15s (8GB RAM, 512GB SSD)',
    'Used for 2 years. Excellent condition. Intel i5 11th gen. Includes original charger and laptop bag. Perfect for a first-year student.',
    28000.00, 'sell', 'like_new', 1, 'DTU Hostel Block C'
  ),
  (
    2, 6,
    'Casio Scientific Calculator FX-991ES',
    'Used for one semester only. All functions working perfectly. No scratches. Comes with original case and manual.',
    500.00, 'sell', 'like_new', 1, 'DTU Library Area'
  ),
  (
    3, 7,
    'Yamaha Acoustic Guitar',
    'Perfect for beginners and intermediate players. Renting out during semester holidays. Comes with picks and a carry bag.',
    300.00, 'rent', 'good', 1, 'JNU Hostel Zone A'
  ),
  (
    1, 5,
    'Cricket Bat (SG Cobra Gold)',
    'Full size bat. Used for 1 season. Great pickup. Looking to exchange for a badminton racket set.',
    0.00, 'exchange', 'good', 1, 'DTU Sports Ground'
  ),
  (
    2, 10,
    'Single Bed Mattress (72x36 inch)',
    'Moving out of hostel. Donating a good quality foam mattress. Pick up only. First come first serve.',
    0.00, 'donate', 'fair', 1, 'DTU Ladies Hostel'
  ),
  (
    3, 1,
    'NCERT Chemistry Class 12 (Set of 2)',
    'Part 1 and Part 2 both included. No torn pages. Slightly yellowed cover. Great for competitive exam revision.',
    120.00, 'sell', 'good', 1, 'JNU Campus Gate'
  ),
  (
    1, 4,
    'Wooden Study Table with Shelf',
    'Compact and sturdy. 3 feet wide. Fits perfectly in a hostel room. Selling as I am graduating.',
    1800.00, 'sell', 'fair', 1, 'DTU Campus, Hostel Block B'
  );


-- ─────────────────────────────────────────────────────────────
-- SEED: wishlist
-- ─────────────────────────────────────────────────────────────
INSERT INTO wishlist (user_id, product_id) VALUES
  (2, 1),
  (2, 2),
  (3, 3),
  (1, 4);


-- ─────────────────────────────────────────────────────────────
-- SEED: conversations & messages
-- ─────────────────────────────────────────────────────────────
INSERT INTO conversations (participant_one, participant_two, product_id) VALUES
  (2, 1, 2);

INSERT INTO messages (conversation_id, sender_id, content) VALUES
  (1, 2, 'Hi! Is the HP laptop still available?'),
  (1, 1, 'Yes it is! You can come check it at DTU Hostel Block C any evening.'),
  (1, 2, 'Great, can we meet tomorrow at 5pm?'),
  (1, 1, 'Sure! See you then.');


-- ─────────────────────────────────────────────────────────────
-- SEED: reviews
-- ─────────────────────────────────────────────────────────────
INSERT INTO reviews (product_id, reviewer_id, seller_id, rating, comment) VALUES
  (
    1, 2, 1, 5,
    'Excellent condition! Exactly as described. The seller was very responsive and the pickup was smooth.'
  ),
  (
    3, 1, 2, 4,
    'Calculator works perfectly. Delivery was quick. Would recommend this seller.'
  );


-- ─────────────────────────────────────────────────────────────
-- SEED: notifications
-- ─────────────────────────────────────────────────────────────
INSERT INTO notifications (user_id, type, title, message, link) VALUES
  (
    1, 'message',
    'New Message from Priya',
    'Priya Sharma sent you a message about your HP Laptop listing.',
    '/pages/chat.html'
  ),
  (
    1, 'review',
    'New Review Received',
    'You received a 5-star review on Engineering Mathematics textbook.',
    '/pages/product-detail.html?id=1'
  ),
  (
    2, 'wishlist',
    'Price Drop Alert',
    'A product in your wishlist has been updated.',
    '/pages/wishlist.html'
  );


-- ─────────────────────────────────────────────────────────────
-- SEED: reservations
-- ─────────────────────────────────────────────────────────────
INSERT INTO reservations
  (product_id, buyer_id, seller_id, status, pickup_location, pickup_date, pickup_time, notes)
VALUES
  (
    1, 2, 1, 'completed',
    'DTU Library Entrance', '2024-11-20', '17:00:00',
    'Please bring the book in a plastic bag if possible.'
  );


-- ─────────────────────────────────────────────────────────────
-- SEED: transactions
-- ─────────────────────────────────────────────────────────────
INSERT INTO transactions
  (reservation_id, product_id, buyer_id, seller_id, transaction_type, amount, status)
VALUES
  (1, 1, 2, 1, 'sale', 180.00, 'completed');