const express    = require('express');
const router     = express.Router();
const searchCtrl = require('../controllers/searchController');

// All search routes are public.
// The search controller reads req.user?.id if a token is present
// (to mark wishlisted items), but auth is not required.

// GET /api/search               — main search + filter
router.get('/',            searchCtrl.search);

// GET /api/search/suggestions   — autocomplete dropdown
router.get('/suggestions', searchCtrl.getSuggestions);

// GET /api/search/popular       — trending searches
router.get('/popular',     searchCtrl.getPopularSearches);

// GET /api/search/categories    — categories with product counts
router.get('/categories',  searchCtrl.getCategoriesWithCount);

module.exports = router;