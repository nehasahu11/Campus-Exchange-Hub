-- ═══════════════════════════════════════════════════════════════
-- Campus Exchange Hub — Complete Database Schema
-- MySQL 8.0+
-- ═══════════════════════════════════════════════════════════════

-- Drop and recreate database for a clean setup
DROP DATABASE IF EXISTS campus_exchange_hub;
CREATE DATABASE campus_exchange_hub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_exchange_hub;

-- ─────────────────────────────────────────────────────────────
-- TABLE 1: categories
-- Stores product categories (Books, Electronics, etc.)
-- No foreign keys — referenced by products
-- ─────────────────────────────────────────────────────────────
CREATE TABLE categories (
    id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100)    NOT NULL,
    icon        VARCHAR(100)    NOT NULL DEFAULT 'bi-tag',
    slug        VARCHAR(100)    NOT NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_category_name UNIQUE (name),
    CONSTRAINT uq_category_slug UNIQUE (slug)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 2: users
-- Stores all registered student accounts
-- ─────────────────────────────────────────────────────────────
CREATE TABLE users (
    id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100)    NOT NULL,
    email           VARCHAR(150)    NOT NULL,
    student_id      VARCHAR(50)     NOT NULL,
    college         VARCHAR(200)    NOT NULL,
    password_hash   VARCHAR(255)    NOT NULL,
    avatar_url      VARCHAR(500)    DEFAULT NULL,
    phone           VARCHAR(15)     DEFAULT NULL,
    bio             TEXT            DEFAULT NULL,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_user_email      UNIQUE (email),
    CONSTRAINT uq_user_student_id UNIQUE (student_id),

    INDEX idx_users_email      (email),
    INDEX idx_users_is_active  (is_active)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 3: products
-- Core table — every listing (sell, rent, exchange, donate)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE products (
    id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    seller_id       INT UNSIGNED    NOT NULL,
    category_id     INT UNSIGNED    NOT NULL,
    title           VARCHAR(255)    NOT NULL,
    description     TEXT            NOT NULL,
    price           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    listing_type    ENUM('sell','rent','exchange','donate')         NOT NULL,
    condition_type  ENUM('new','like_new','good','fair','poor')     NOT NULL,
    is_available    TINYINT(1)      NOT NULL DEFAULT 1,
    location        VARCHAR(200)    DEFAULT NULL,
    views           INT UNSIGNED    NOT NULL DEFAULT 0,
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_products_seller
        FOREIGN KEY (seller_id)   REFERENCES users(id)       ON DELETE CASCADE,
    CONSTRAINT fk_products_category
        FOREIGN KEY (category_id) REFERENCES categories(id)  ON DELETE RESTRICT,

    INDEX idx_products_seller_id    (seller_id),
    INDEX idx_products_category_id  (category_id),
    INDEX idx_products_listing_type (listing_type),
    INDEX idx_products_is_available (is_available),
    INDEX idx_products_price        (price),
    INDEX idx_products_created_at   (created_at),
    FULLTEXT INDEX ft_products_search (title, description)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 4: product_images
-- Stores Cloudinary URLs for each product (up to 5 images)
-- One image is marked as primary for thumbnail display
-- ─────────────────────────────────────────────────────────────
CREATE TABLE product_images (
    id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    product_id  INT UNSIGNED    NOT NULL,
    image_url   VARCHAR(500)    NOT NULL,
    public_id   VARCHAR(300)    NOT NULL,
    is_primary  TINYINT(1)      NOT NULL DEFAULT 0,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_images_product
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,

    INDEX idx_images_product_id (product_id),
    INDEX idx_images_is_primary (is_primary)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 5: wishlist
-- Tracks which products each user has saved to their wishlist
-- Unique constraint prevents duplicate entries
-- ─────────────────────────────────────────────────────────────
CREATE TABLE wishlist (
    id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED    NOT NULL,
    product_id  INT UNSIGNED    NOT NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_wishlist_user_product UNIQUE (user_id, product_id),

    CONSTRAINT fk_wishlist_user
        FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_wishlist_product
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,

    INDEX idx_wishlist_user_id    (user_id),
    INDEX idx_wishlist_product_id (product_id)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 6: reservations
-- Pay-at-pickup workflow — buyer requests, seller confirms
-- Tracks pickup location, date, time, and current status
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservations (
    id               INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    product_id       INT UNSIGNED   NOT NULL,
    buyer_id         INT UNSIGNED   NOT NULL,
    seller_id        INT UNSIGNED   NOT NULL,
    status           ENUM('pending','confirmed','completed','cancelled')
                                    NOT NULL DEFAULT 'pending',
    pickup_location  VARCHAR(300)   DEFAULT NULL,
    pickup_date      DATE           DEFAULT NULL,
    pickup_time      TIME           DEFAULT NULL,
    notes            TEXT           DEFAULT NULL,
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_reservations_product
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_reservations_buyer
        FOREIGN KEY (buyer_id)   REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_reservations_seller
        FOREIGN KEY (seller_id)  REFERENCES users(id)    ON DELETE CASCADE,

    INDEX idx_reservations_product_id (product_id),
    INDEX idx_reservations_buyer_id   (buyer_id),
    INDEX idx_reservations_seller_id  (seller_id),
    INDEX idx_reservations_status     (status)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 7: conversations
-- One row per unique chat thread between two users about a product
-- Ensures no duplicate threads for the same user pair + product
-- ─────────────────────────────────────────────────────────────
CREATE TABLE conversations (
    id               INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    participant_one  INT UNSIGNED   NOT NULL,
    participant_two  INT UNSIGNED   NOT NULL,
    product_id       INT UNSIGNED   DEFAULT NULL,
    last_message_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_conversation UNIQUE (participant_one, participant_two, product_id),

    CONSTRAINT fk_conv_participant_one
        FOREIGN KEY (participant_one) REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_conv_participant_two
        FOREIGN KEY (participant_two) REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_conv_product
        FOREIGN KEY (product_id)      REFERENCES products(id) ON DELETE SET NULL,

    INDEX idx_conv_participant_one   (participant_one),
    INDEX idx_conv_participant_two   (participant_two),
    INDEX idx_conv_last_message_at   (last_message_at)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 8: messages
-- Individual chat messages within a conversation
-- ─────────────────────────────────────────────────────────────
CREATE TABLE messages (
    id               INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    conversation_id  INT UNSIGNED   NOT NULL,
    sender_id        INT UNSIGNED   NOT NULL,
    content          TEXT           NOT NULL,
    is_read          TINYINT(1)     NOT NULL DEFAULT 0,
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_messages_conversation
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    CONSTRAINT fk_messages_sender
        FOREIGN KEY (sender_id)       REFERENCES users(id)         ON DELETE CASCADE,

    INDEX idx_messages_conversation_id (conversation_id),
    INDEX idx_messages_sender_id       (sender_id),
    INDEX idx_messages_is_read         (is_read),
    INDEX idx_messages_created_at      (created_at)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 9: reviews
-- One review per user per product — enforced by unique constraint
-- Stores rating (1–5) and optional written comment
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reviews (
    id           INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    product_id   INT UNSIGNED   NOT NULL,
    reviewer_id  INT UNSIGNED   NOT NULL,
    seller_id    INT UNSIGNED   NOT NULL,
    rating       TINYINT UNSIGNED NOT NULL,
    comment      TEXT           DEFAULT NULL,
    created_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_review_user_product UNIQUE (product_id, reviewer_id),
    CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),

    CONSTRAINT fk_reviews_product
        FOREIGN KEY (product_id)  REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_reviewer
        FOREIGN KEY (reviewer_id) REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_reviews_seller
        FOREIGN KEY (seller_id)   REFERENCES users(id)    ON DELETE CASCADE,

    INDEX idx_reviews_product_id  (product_id),
    INDEX idx_reviews_reviewer_id (reviewer_id),
    INDEX idx_reviews_seller_id   (seller_id),
    INDEX idx_reviews_rating      (rating)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 10: notifications
-- System and activity notifications per user
-- type field identifies notification category for icon/color rendering
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notifications (
    id          INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED   NOT NULL,
    type        VARCHAR(50)    NOT NULL,
    title       VARCHAR(255)   NOT NULL,
    message     TEXT           NOT NULL,
    link        VARCHAR(500)   DEFAULT NULL,
    is_read     TINYINT(1)     NOT NULL DEFAULT 0,
    created_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    INDEX idx_notifications_user_id (user_id),
    INDEX idx_notifications_is_read (is_read),
    INDEX idx_notifications_created_at (created_at)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 11: reports
-- Community reports against a product or another user
-- Either reported_product_id OR reported_user_id is set (not both)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reports (
    id                   INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    reporter_id          INT UNSIGNED   NOT NULL,
    reported_product_id  INT UNSIGNED   DEFAULT NULL,
    reported_user_id     INT UNSIGNED   DEFAULT NULL,
    reason               ENUM('spam','misleading','prohibited','fraud','offensive','other')
                                        NOT NULL,
    description          TEXT           DEFAULT NULL,
    status               ENUM('pending','reviewed','resolved','dismissed')
                                        NOT NULL DEFAULT 'pending',
    created_at           TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_reports_reporter
        FOREIGN KEY (reporter_id)         REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_reports_product
        FOREIGN KEY (reported_product_id) REFERENCES products(id) ON DELETE SET NULL,
    CONSTRAINT fk_reports_reported_user
        FOREIGN KEY (reported_user_id)    REFERENCES users(id)    ON DELETE SET NULL,

    INDEX idx_reports_reporter_id (reporter_id),
    INDEX idx_reports_status      (status)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 12: transactions
-- Permanent record created when a reservation is completed
-- Captures the final state: type, amount, participants, product
-- ─────────────────────────────────────────────────────────────
CREATE TABLE transactions (
    id               INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    reservation_id   INT UNSIGNED   DEFAULT NULL,
    product_id       INT UNSIGNED   NOT NULL,
    buyer_id         INT UNSIGNED   NOT NULL,
    seller_id        INT UNSIGNED   NOT NULL,
    transaction_type ENUM('sale','rent','exchange','donation')
                                    NOT NULL,
    amount           DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
    status           ENUM('completed','cancelled')
                                    NOT NULL DEFAULT 'completed',
    completed_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transactions_reservation
        FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE SET NULL,
    CONSTRAINT fk_transactions_product
        FOREIGN KEY (product_id)     REFERENCES products(id)     ON DELETE CASCADE,
    CONSTRAINT fk_transactions_buyer
        FOREIGN KEY (buyer_id)       REFERENCES users(id)        ON DELETE CASCADE,
    CONSTRAINT fk_transactions_seller
        FOREIGN KEY (seller_id)      REFERENCES users(id)        ON DELETE CASCADE,

    INDEX idx_transactions_buyer_id   (buyer_id),
    INDEX idx_transactions_seller_id  (seller_id),
    INDEX idx_transactions_product_id (product_id),
    INDEX idx_transactions_type       (transaction_type),
    INDEX idx_transactions_completed_at (completed_at)
);


-- ─────────────────────────────────────────────────────────────
-- TABLE 13: password_resets
-- Stores OTP codes for forgot-password flow
-- OTPs expire after 15 minutes and are single-use
-- ─────────────────────────────────────────────────────────────
CREATE TABLE password_resets (
    id          INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED   NOT NULL,
    otp_code    VARCHAR(6)     NOT NULL,
    expires_at  TIMESTAMP      NOT NULL,
    is_used     TINYINT(1)     NOT NULL DEFAULT 0,
    created_at  TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_password_resets_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    INDEX idx_password_resets_user_id (user_id),
    INDEX idx_password_resets_otp     (otp_code),
    INDEX idx_password_resets_expires (expires_at)
);