const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');

/* ─────────────────────────────────────────────────────────
   GET /api/dashboard
   Protected — aggregates all data needed for the student
   dashboard in a single round-trip.

   Returns:
     user          — full user profile
     stats         — listings, transactions, wishlist, reviews
     reservations  — pending + confirmed counts (as buyer + seller)
     recent_activity — last 8 activity items across all modules
     active_listings — last 4 own listings
     unread        — chat + notification unread counts
     donation_stats — items given, received, active claims
───────────────────────────────────────────────────────── */
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Run all queries in parallel for performance
    const [
      userRows,
      listingCountRows,
      transactionCountRows,
      wishlistCountRows,
      reviewsReceivedRows,
      pendingBuyerRows,
      pendingSellerRows,
      confirmedBuyerRows,
      confirmedSellerRows,
      completedRows,
      activeListingsRows,
      recentTransactionsRows,
      recentNotifRows,
      unreadChatRows,
      unreadNotifRows,
      donationStatsRows,
    ] = await Promise.all([

      // ── User profile ──
      pool.query(
        `SELECT id, name, email, student_id, college, avatar_url,
                phone, bio, created_at
         FROM users WHERE id = ? AND is_active = 1 LIMIT 1`,
        [userId]
      ),

      // ── Active listings count ──
      pool.query(
        `SELECT COUNT(*) AS count
         FROM products WHERE seller_id = ? AND is_available = 1`,
        [userId]
      ),

      // ── Total transactions count (as buyer or seller) ──
      pool.query(
        `SELECT COUNT(*) AS count
         FROM transactions
         WHERE buyer_id = ? OR seller_id = ?`,
        [userId, userId]
      ),

      // ── Wishlist items count ──
      pool.query(
        `SELECT COUNT(*) AS count FROM wishlist WHERE user_id = ?`,
        [userId]
      ),

      // ── Reviews received as seller ──
      pool.query(
        `SELECT COUNT(*) AS count, ROUND(AVG(rating),1) AS avg_rating
         FROM reviews WHERE seller_id = ?`,
        [userId]
      ),

      // ── Pending reservations as buyer ──
      pool.query(
        `SELECT COUNT(*) AS count FROM reservations
         WHERE buyer_id = ? AND status = 'pending'`,
        [userId]
      ),

      // ── Pending reservations as seller ──
      pool.query(
        `SELECT COUNT(*) AS count FROM reservations
         WHERE seller_id = ? AND status = 'pending'`,
        [userId]
      ),

      // ── Confirmed reservations as buyer ──
      pool.query(
        `SELECT COUNT(*) AS count FROM reservations
         WHERE buyer_id = ? AND status = 'confirmed'`,
        [userId]
      ),

      // ── Confirmed reservations as seller ──
      pool.query(
        `SELECT COUNT(*) AS count FROM reservations
         WHERE seller_id = ? AND status = 'confirmed'`,
        [userId]
      ),

      // ── Completed transactions count ──
      pool.query(
        `SELECT COUNT(*) AS count FROM transactions
         WHERE (buyer_id = ? OR seller_id = ?) AND status = 'completed'`,
        [userId, userId]
      ),

      // ── Last 4 active listings with image ──
      pool.query(
        `SELECT p.id, p.title, p.price, p.listing_type,
                p.condition_type, p.is_available, p.views, p.created_at,
                c.name AS category_name,
                pi.image_url AS primary_image
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN product_images pi
                ON pi.product_id = p.id AND pi.is_primary = 1
         WHERE p.seller_id = ?
         ORDER BY p.created_at DESC LIMIT 4`,
        [userId]
      ),

      // ── Last 6 transactions (as buyer or seller) ──
      pool.query(
        `SELECT t.id, t.transaction_type, t.amount, t.status,
                t.completed_at, t.buyer_id, t.seller_id,
                p.title AS product_title,
                buyer.name  AS buyer_name,
                seller.name AS seller_name,
                pi.image_url AS product_image
         FROM transactions t
         JOIN products p      ON p.id      = t.product_id
         JOIN users    buyer  ON buyer.id  = t.buyer_id
         JOIN users    seller ON seller.id = t.seller_id
         LEFT JOIN product_images pi
                ON pi.product_id = t.product_id AND pi.is_primary = 1
         WHERE t.buyer_id = ? OR t.seller_id = ?
         ORDER BY t.completed_at DESC LIMIT 6`,
        [userId, userId]
      ),

      // ── Last 5 unread notifications ──
      pool.query(
        `SELECT id, type, title, message, link, is_read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 5`,
        [userId]
      ),

      // ── Unread chat message count ──
      pool.query(
        `SELECT COUNT(*) AS count
         FROM messages m
         JOIN conversations c ON c.id = m.conversation_id
         WHERE (c.participant_one = ? OR c.participant_two = ?)
           AND m.sender_id != ?
           AND m.is_read   =  0`,
        [userId, userId, userId]
      ),

      // ── Unread notification count ──
      pool.query(
        `SELECT COUNT(*) AS count FROM notifications
         WHERE user_id = ? AND is_read = 0`,
        [userId]
      ),

      // ── Donation stats ──
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM products
            WHERE seller_id = ? AND listing_type = 'donate') AS items_listed,
           (SELECT COUNT(*) FROM transactions
            WHERE seller_id = ? AND transaction_type = 'donation') AS items_donated,
           (SELECT COUNT(*) FROM transactions
            WHERE buyer_id  = ? AND transaction_type = 'donation') AS items_received,
           (SELECT COUNT(*)
            FROM reservations r
            JOIN products p ON p.id = r.product_id AND p.listing_type = 'donate'
            WHERE r.buyer_id = ? AND r.status IN ('pending','confirmed')) AS active_claims`,
        [userId, userId, userId, userId]
      ),
    ]);

    // ── Extract values from query results ──
    const user               = userRows[0][0]          || null;
    const activeListings     = listingCountRows[0][0]?.count || 0;
    const totalTransactions  = transactionCountRows[0][0]?.count || 0;
    const wishlistCount      = wishlistCountRows[0][0]?.count || 0;
    const reviewsReceived    = reviewsReceivedRows[0][0]?.count || 0;
    const avgRating          = reviewsReceivedRows[0][0]?.avg_rating || null;
    const completedCount     = completedRows[0][0]?.count || 0;

    const reservations = {
      pending_as_buyer:    pendingBuyerRows[0][0]?.count   || 0,
      pending_as_seller:   pendingSellerRows[0][0]?.count  || 0,
      confirmed_as_buyer:  confirmedBuyerRows[0][0]?.count || 0,
      confirmed_as_seller: confirmedSellerRows[0][0]?.count || 0,
      total_pending:
        (pendingBuyerRows[0][0]?.count  || 0) +
        (pendingSellerRows[0][0]?.count || 0),
      total_confirmed:
        (confirmedBuyerRows[0][0]?.count  || 0) +
        (confirmedSellerRows[0][0]?.count || 0),
    };

    const recentListings     = activeListingsRows[0];
    const recentTransactions = recentTransactionsRows[0];
    const recentNotifications = recentNotifRows[0];
    const unreadChat         = unreadChatRows[0][0]?.count   || 0;
    const unreadNotifs       = unreadNotifRows[0][0]?.count  || 0;
    const donationStats      = donationStatsRows[0][0] || {
      items_listed: 0, items_donated: 0, items_received: 0, active_claims: 0,
    };

    // ── Build activity feed ──
    // Merge recent transactions + notifications into a chronological list
    const activity = [];

    recentTransactions.forEach(tx => {
      const isSeller = tx.seller_id === userId;
      activity.push({
        type:       'transaction',
        subtype:    tx.transaction_type,
        title:      isSeller
          ? `You sold "${tx.product_title}"`
          : `You received "${tx.product_title}"`,
        detail:     isSeller
          ? tx.transaction_type === 'donation'
            ? `Donated to ${tx.buyer_name}`
            : `Sold to ${tx.buyer_name} for ₹${Number(tx.amount).toLocaleString('en-IN')}`
          : tx.transaction_type === 'donation'
            ? `Free from ${tx.seller_name}`
            : `Purchased from ${tx.seller_name} for ₹${Number(tx.amount).toLocaleString('en-IN')}`,
        image:      tx.product_image || null,
        link:       `/pages/transactions.html`,
        created_at: tx.completed_at,
        color:      isSeller ? 'var(--color-success)' : 'var(--color-info)',
        dot_color:  isSeller ? 'var(--color-success)' : 'var(--color-info)',
      });
    });

    recentNotifications.forEach(n => {
      activity.push({
        type:       'notification',
        subtype:    n.type,
        title:      n.title,
        detail:     n.message,
        link:       n.link || '/pages/notifications.html',
        created_at: n.created_at,
        is_read:    n.is_read,
        color:      n.is_read ? 'var(--gray-300)' : 'var(--accent-500)',
        dot_color:  n.is_read ? 'var(--gray-300)' : 'var(--accent-500)',
      });
    });

    // Sort by date descending, take latest 8
    activity.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const recentActivity = activity.slice(0, 8);

    return res.status(200).json(
      successResponse('Dashboard data fetched.', {
        user,
        stats: {
          active_listings:    activeListings,
          total_transactions: totalTransactions,
          wishlist_count:     wishlistCount,
          reviews_received:   reviewsReceived,
          avg_seller_rating:  avgRating,
          completed_trades:   completedCount,
        },
        reservations,
        recent_activity:      recentActivity,
        recent_listings:      recentListings,
        recent_transactions:  recentTransactions,
        unread: {
          chat:          unreadChat,
          notifications: unreadNotifs,
          total:         unreadChat + unreadNotifs,
        },
        donation_stats: donationStats,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/dashboard/quick-stats
   Protected — lightweight poll endpoint (used to refresh
   badge counts every 30s without re-loading all dashboard data)
───────────────────────────────────────────────────────── */
const getQuickStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [chatRows, notifRows, pendingRows] = await Promise.all([
      pool.query(
        `SELECT COUNT(*) AS count
         FROM messages m
         JOIN conversations c ON c.id = m.conversation_id
         WHERE (c.participant_one = ? OR c.participant_two = ?)
           AND m.sender_id != ? AND m.is_read = 0`,
        [userId, userId, userId]
      ),
      pool.query(
        `SELECT COUNT(*) AS count FROM notifications
         WHERE user_id = ? AND is_read = 0`,
        [userId]
      ),
      pool.query(
        `SELECT COUNT(*) AS count FROM reservations
         WHERE (buyer_id = ? OR seller_id = ?)
           AND status IN ('pending','confirmed')`,
        [userId, userId]
      ),
    ]);

    return res.status(200).json(
      successResponse('Quick stats fetched.', {
        unread_chat:          chatRows[0][0]?.count   || 0,
        unread_notifications: notifRows[0][0]?.count  || 0,
        active_reservations:  pendingRows[0][0]?.count || 0,
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard, getQuickStats };