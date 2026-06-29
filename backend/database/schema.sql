CREATE DATABASE IF NOT EXISTS campus_exchange_hub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_exchange_hub;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  student_id    VARCHAR(50)  NOT NULL UNIQUE,
  college       VARCHAR(200) NOT NULL,
  phone         VARCHAR(20)  DEFAULT NULL,
  avatar_url    TEXT         DEFAULT NULL,
  bio           TEXT         DEFAULT NULL,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email     (email),
  INDEX idx_users_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  slug       VARCHAR(100) NOT NULL UNIQUE,
  icon       VARCHAR(50)  DEFAULT 'bi-tag',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  seller_id      INT UNSIGNED NOT NULL,
  category_id    INT UNSIGNED NOT NULL,
  listing_type   ENUM('sell','rent','exchange','donate') NOT NULL DEFAULT 'sell',
  title          VARCHAR(150) NOT NULL,
  description    TEXT         NOT NULL,
  condition_type ENUM('new','like_new','good','fair','poor') NOT NULL DEFAULT 'good',
  price          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  location       VARCHAR(200) NOT NULL,
  is_available   TINYINT(1)   NOT NULL DEFAULT 1,
  views          INT UNSIGNED NOT NULL DEFAULT 0,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id)   REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_products_seller      (seller_id),
  INDEX idx_products_category    (category_id),
  INDEX idx_products_type_avail  (listing_type, is_available),
  FULLTEXT INDEX ft_products_title_desc (title, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS product_images (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  image_url  TEXT         NOT NULL,
  is_primary TINYINT(1)   NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_pimages_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS wishlist (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlist (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_wishlist_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reservations (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id      INT UNSIGNED NOT NULL,
  buyer_id        INT UNSIGNED NOT NULL,
  seller_id       INT UNSIGNED NOT NULL,
  status          ENUM('pending','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
  pickup_location VARCHAR(300) NOT NULL,
  pickup_date     DATE         DEFAULT NULL,
  pickup_time     TIME         DEFAULT NULL,
  notes           TEXT         DEFAULT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (buyer_id)   REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (seller_id)  REFERENCES users(id)    ON DELETE CASCADE,
  INDEX idx_res_buyer_status  (buyer_id,  status),
  INDEX idx_res_seller_status (seller_id, status),
  INDEX idx_res_product       (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS conversations (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  participant_one INT UNSIGNED NOT NULL,
  participant_two INT UNSIGNED NOT NULL,
  product_id      INT UNSIGNED DEFAULT NULL,
  last_message_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (participant_one) REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (participant_two) REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id)      REFERENCES products(id) ON DELETE SET NULL,
  UNIQUE KEY uq_conv (participant_one, participant_two, product_id),
  INDEX idx_conv_p1 (participant_one),
  INDEX idx_conv_p2 (participant_two)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS messages (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id       INT UNSIGNED NOT NULL,
  content         TEXT         NOT NULL,
  is_read         TINYINT(1)   NOT NULL DEFAULT 0,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id)       REFERENCES users(id)         ON DELETE CASCADE,
  INDEX idx_msg_conv   (conversation_id),
  INDEX idx_msg_sender (sender_id),
  INDEX idx_msg_read   (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reviews (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  reviewer_id INT UNSIGNED NOT NULL,
  seller_id   INT UNSIGNED NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT DEFAULT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review (product_id, reviewer_id),
  FOREIGN KEY (product_id)  REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (seller_id)   REFERENCES users(id)    ON DELETE CASCADE,
  INDEX idx_reviews_seller (seller_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  type       ENUM('message','review','reservation','wishlist','system') NOT NULL DEFAULT 'system',
  title      VARCHAR(200) NOT NULL,
  message    TEXT         NOT NULL,
  link       VARCHAR(300) DEFAULT NULL,
  is_read    TINYINT(1)   NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reports (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporter_id         INT UNSIGNED NOT NULL,
  reported_product_id INT UNSIGNED DEFAULT NULL,
  reported_user_id    INT UNSIGNED DEFAULT NULL,
  reason              ENUM('spam','misleading','prohibited','fraud','offensive','other') NOT NULL,
  description         TEXT DEFAULT NULL,
  status              ENUM('pending','reviewed','resolved','dismissed') NOT NULL DEFAULT 'pending',
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id)         REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (reported_product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (reported_user_id)    REFERENCES users(id)    ON DELETE SET NULL,
  INDEX idx_reports_reporter (reporter_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transactions (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reservation_id   INT UNSIGNED DEFAULT NULL,
  product_id       INT UNSIGNED NOT NULL,
  buyer_id         INT UNSIGNED NOT NULL,
  seller_id        INT UNSIGNED NOT NULL,
  transaction_type ENUM('sale','rent','exchange','donation') NOT NULL DEFAULT 'sale',
  amount           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status           ENUM('completed') NOT NULL DEFAULT 'completed',
  completed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE SET NULL,
  FOREIGN KEY (product_id)     REFERENCES products(id)     ON DELETE CASCADE,
  FOREIGN KEY (buyer_id)       REFERENCES users(id)        ON DELETE CASCADE,
  FOREIGN KEY (seller_id)      REFERENCES users(id)        ON DELETE CASCADE,
  INDEX idx_tx_buyer  (buyer_id,  transaction_type),
  INDEX idx_tx_seller (seller_id, transaction_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_resets (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  otp        VARCHAR(10)  NOT NULL,
  is_used    TINYINT(1)   NOT NULL DEFAULT 0,
  expires_at TIMESTAMP    NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_pr_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;