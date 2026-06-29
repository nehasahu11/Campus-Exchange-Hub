const express    = require('express');
const router     = express.Router();
const chatCtrl   = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

router.get('/conversations',                    protect, chatCtrl.getConversations);
router.post('/start',                           protect, chatCtrl.startConversation);
router.get('/conversations/:id',                protect, chatCtrl.getConversation);
router.patch('/conversations/:id/read',         protect, chatCtrl.markConversationRead);
router.post('/send',                            protect, chatCtrl.sendMessage);
router.get('/conversations/:id/poll',           protect, chatCtrl.pollMessages);
router.get('/conversations/:id/messages',       protect, chatCtrl.getOlderMessages);
router.get('/unread',                           protect, chatCtrl.getUnreadCount);

module.exports = router;