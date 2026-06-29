const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');

const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [
      userRows, listingRows, txRows, wishlistRows, reviewRows,
      pendingBuyerRows, pendingSellerRows, confirmedBuyerRows, confirmedSellerRows,
      completedRows, recentListingsRows, recentTxRows, recentNotifRows,
      unreadChatRows, unreadNotifRows, donationRows,
    ] = await Promise.all([
      pool.query(`SELECT id, name, email, student_id, college, avatar_url, phone, bio, created_at FROM users WHERE id=? AND is_active=1 LIMIT 1`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM products WHERE seller_id=? AND is_available=1`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM transactions WHERE buyer_id=? OR seller_id=?`, [userId, userId]),
      pool.query(`SELECT COUNT(*) AS count FROM wishlist WHERE user_id=?`, [userId]),
      pool.query(`SELECT COUNT(*) AS count, ROUND(AVG(rating),1) AS avg_rating FROM reviews WHERE seller_id=?`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE buyer_id=? AND status='pending'`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE seller_id=? AND status='pending'`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE buyer_id=? AND status='confirmed'`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE seller_id=? AND status='confirmed'`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM transactions WHERE (buyer_id=? OR seller_id=?) AND status='completed'`, [userId, userId]),
      pool.query(`SELECT p.id, p.title, p.price, p.listing_type, p.condition_type, p.is_available, p.views, p.created_at, c.name AS category_name, pi.image_url AS primary_image FROM products p LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1 WHERE p.seller_id=? ORDER BY p.created_at DESC LIMIT 4`, [userId]),
      pool.query(`SELECT t.id, t.transaction_type, t.amount, t.completed_at, t.buyer_id, t.seller_id, p.title AS product_title, buyer.name AS buyer_name, seller.name AS seller_name, pi.image_url AS product_image FROM transactions t JOIN products p ON p.id=t.product_id JOIN users buyer ON buyer.id=t.buyer_id JOIN users seller ON seller.id=t.seller_id LEFT JOIN product_images pi ON pi.product_id=t.product_id AND pi.is_primary=1 WHERE t.buyer_id=? OR t.seller_id=? ORDER BY t.completed_at DESC LIMIT 6`, [userId, userId]),
      pool.query(`SELECT id, type, title, message, link, is_read, created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 5`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE (c.participant_one=? OR c.participant_two=?) AND m.sender_id!=? AND m.is_read=0`, [userId, userId, userId]),
      pool.query(`SELECT COUNT(*) AS count FROM notifications WHERE user_id=? AND is_read=0`, [userId]),
      pool.query(`SELECT (SELECT COUNT(*) FROM products WHERE seller_id=? AND listing_type='donate') AS items_listed, (SELECT COUNT(*) FROM transactions WHERE seller_id=? AND transaction_type='donation') AS items_donated, (SELECT COUNT(*) FROM transactions WHERE buyer_id=? AND transaction_type='donation') AS items_received, (SELECT COUNT(*) FROM reservations r JOIN products p ON p.id=r.product_id AND p.listing_type='donate' WHERE r.buyer_id=? AND r.status IN ('pending','confirmed')) AS active_claims`, [userId, userId, userId, userId]),
    ]);

    const user = userRows[0][0];

    const reservations = {
      pending_as_buyer:    pendingBuyerRows[0][0]?.count   || 0,
      pending_as_seller:   pendingSellerRows[0][0]?.count  || 0,
      confirmed_as_buyer:  confirmedBuyerRows[0][0]?.count || 0,
      confirmed_as_seller: confirmedSellerRows[0][0]?.count || 0,
      total_pending:  (pendingBuyerRows[0][0]?.count  || 0) + (pendingSellerRows[0][0]?.count  || 0),
      total_confirmed:(confirmedBuyerRows[0][0]?.count || 0) + (confirmedSellerRows[0][0]?.count || 0),
    };

    // Build activity feed
    const activity = [];
    recentTxRows[0].forEach(tx => {
      const isSeller = tx.seller_id === userId;
      activity.push({
        type: 'transaction', subtype: tx.transaction_type,
        title: isSeller ? `You sold "${tx.product_title}"` : `You received "${tx.product_title}"`,
        detail: isSeller ? `Sold to ${tx.buyer_name}` : `From ${tx.seller_name}`,
        link: '/pages/transactions.html', created_at: tx.completed_at,
      });
    });
    recentNotifRows[0].forEach(n => {
      activity.push({
        type: 'notification', subtype: n.type, title: n.title, detail: n.message,
        link: n.link || '/pages/notifications.html', created_at: n.created_at, is_read: n.is_read,
      });
    });
    activity.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return res.status(200).json(successResponse('Dashboard data.', {
      user,
      stats: {
        active_listings:    listingRows[0][0]?.count        || 0,
        total_transactions: txRows[0][0]?.count             || 0,
        wishlist_count:     wishlistRows[0][0]?.count       || 0,
        reviews_received:   reviewRows[0][0]?.count         || 0,
        avg_seller_rating:  reviewRows[0][0]?.avg_rating    || null,
        completed_trades:   completedRows[0][0]?.count      || 0,
      },
      reservations,
      recent_activity: activity.slice(0, 8),
      recent_listings: recentListingsRows[0],
      recent_transactions: recentTxRows[0],
      unread: {
        chat:          unreadChatRows[0][0]?.count  || 0,
        notifications: unreadNotifRows[0][0]?.count || 0,
        total:        (unreadChatRows[0][0]?.count  || 0) + (unreadNotifRows[0][0]?.count || 0),
      },
      donation_stats: donationRows[0][0] || { items_listed:0, items_donated:0, items_received:0, active_claims:0 },
    }));
  } catch (error) { next(error); }
};

const getQuickStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [chatRows, notifRows, pendingRows] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS count FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE (c.participant_one=? OR c.participant_two=?) AND m.sender_id!=? AND m.is_read=0`, [userId, userId, userId]),
      pool.query(`SELECT COUNT(*) AS count FROM notifications WHERE user_id=? AND is_read=0`, [userId]),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE (buyer_id=? OR seller_id=?) AND status IN ('pending','confirmed')`, [userId, userId]),
    ]);
    return res.status(200).json(successResponse('Quick stats.', {
      unread_chat:          chatRows[0][0]?.count   || 0,
      unread_notifications: notifRows[0][0]?.count  || 0,
      active_reservations:  pendingRows[0][0]?.count || 0,
    }));
  } catch (error) { next(error); }
};

module.exports = { getDashboard, getQuickStats };