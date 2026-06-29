const express    = require('express');
const router     = express.Router();
const searchCtrl = require('../controllers/searchController');
const { optionalAuth } = require('../middleware/authMiddleware');

router.get('/',           optionalAuth, searchCtrl.search);
router.get('/suggestions',              searchCtrl.getSuggestions);
router.get('/popular',                  searchCtrl.getPopularSearches);
router.get('/categories',               searchCtrl.getCategoriesWithCount);

module.exports = router;