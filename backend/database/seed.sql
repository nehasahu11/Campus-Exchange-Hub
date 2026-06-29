USE campus_exchange_hub;

INSERT INTO categories (name, slug, icon) VALUES
('Books & Study Materials', 'books-study-materials',   'bi-book'),
('Electronics',             'electronics',              'bi-laptop'),
('Clothing & Accessories',  'clothing-accessories',     'bi-bag'),
('Furniture',               'furniture',                'bi-house'),
('Sports & Fitness',        'sports-fitness',           'bi-bicycle'),
('Stationery',              'stationery',               'bi-pencil'),
('Musical Instruments',     'musical-instruments',      'bi-music-note-beamed'),
('Lab Equipment',           'lab-equipment',            'bi-eyedropper'),
('Art Supplies',            'art-supplies',             'bi-palette'),
('Hostel Essentials',       'hostel-essentials',        'bi-box-seam')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO users (name, email, password_hash, student_id, college, phone, bio) VALUES
('Arjun Mehta',  'arjun@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DTU2021001', 'Delhi Technological University', '9876543210', 'Final year CSE student. Selling books and electronics.'),
('Priya Sharma', 'priya@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DTU2021002', 'Delhi Technological University', '9876543211', 'Looking for study materials and hostel essentials.'),
('Rohan Verma',  'rohan@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DTU2021003', 'Delhi Technological University', '9876543212', 'Music lover. Renting guitar and selling sports gear.')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO products (seller_id, category_id, listing_type, title, description, condition_type, price, location) VALUES
(1, 1, 'sell',     'Engineering Mathematics — R.K. Jain',      'Complete book with solved examples. Very few marks. Perfect for 2nd year students.', 'good',    350.00,  'DTU Library Gate'),
(1, 2, 'sell',     'HP Laptop 15s Intel i5 8GB RAM',           'Used for 2 years. Works perfectly. Comes with original charger and bag.', 'good',    28000.00, 'DTU Main Gate'),
(2, 4, 'donate',   'Single Bed Mattress',                       'Moving out of hostel. Good condition. Pick up only.', 'good',    0.00,    'Hostel Block B'),
(2, 1, 'exchange', 'Data Structures by Cormen',                 'Want to exchange for Algorithm Design or any ML book.', 'like_new', 0.00,   'DTU Canteen'),
(3, 7, 'rent',     'Yamaha F310 Acoustic Guitar + Bag',        'Great beginner guitar. Renting per month. Serious inquiries only.', 'good',    300.00,  'Hostel Block A'),
(1, 5, 'sell',     'Cricket Bat + Pads Set',                   'MRF bat, used for one season. Selling because shifting to studies.', 'fair',   1500.00, 'DTU Sports Ground'),
(3, 6, 'sell',     'Scientific Calculator Casio FX-991EX',     'Used for 1 year. All functions working. Comes with case.', 'like_new', 800.00, 'DTU Lecture Hall'),
(2, 10,'donate',   'Pressure Cooker 3L — Hawkins',             'No longer needed. Works perfectly. Donated to whoever needs it first.', 'good',   0.00,    'Girls Hostel Reception')
;