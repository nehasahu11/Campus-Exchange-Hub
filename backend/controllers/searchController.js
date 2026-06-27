const searchModel  = require('../models/searchModel');
const { paginate, successResponse } = require('../utils/helpers');
const { validatePagination }        = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   GET /api/search
   Public — full search with filters, sort, and pagination

   Query params:
     q            — keyword string
     types        — comma-separated listing types e.g. "sell,rent"
     categories   — comma-separated category ids e.g. "1,3"
     conditions   — comma-separated conditions e.g. "new,like_new"
     min_price    — number
     max_price    — number
     sort         — relevance | newest | oldest | price_asc | price_desc | popular
     page         — integer (default 1)
     limit        — integer (default 12, max 50)
───────────────────────────────────────────────────────── */
const search = async (req, res, next) => {
  try {
    const {
      q,
      types,
      categories,
      conditions,
      min_price,
      max_price,
      sort  = 'relevance',
      page,
      limit,
    } = req.query;

    const { page: currentPage, limit: perPage } = validatePagination(page, limit);

    // ── Parse comma-separated list params ──
    const listing_types = types
      ? types.split(',').map(s => s.trim()).filter(s =>
          ['sell','rent','exchange','donate'].includes(s)
        )
      : [];

    const category_ids = categories
      ? categories.split(',').map(Number).filter(n => !isNaN(n) && n > 0)
      : [];

    const condition_list = conditions
      ? conditions.split(',').map(s => s.trim()).filter(s =>
          ['new','like_new','good','fair','poor'].includes(s)
        )
      : [];

    // ── Validate price range ──
    const minPrice = min_price && !isNaN(parseFloat(min_price))
      ? parseFloat(min_price)
      : undefined;

    const maxPrice = max_price && !isNaN(parseFloat(max_price))
      ? parseFloat(max_price)
      : undefined;

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      return res.status(400).json({
        success: false,
        message: 'min_price cannot be greater than max_price.',
      });
    }

    // ── Run count first for pagination ──
    const countResult = await searchModel.searchProducts({
      keyword:       q?.trim()     || '',
      listing_types,
      category_ids,
      conditions:    condition_list,
      min_price:     minPrice,
      max_price:     maxPrice,
      sort,
      limit:         1,
      offset:        0,
      viewer_user_id: req.user?.id || null,
    });

    const { currentPage: cp, perPage: pp, totalPages, offset } = paginate(
      currentPage, perPage, countResult.total
    );

    // ── Run paginated search ──
    const { results, total } = await searchModel.searchProducts({
      keyword:        q?.trim()    || '',
      listing_types,
      category_ids,
      conditions:     condition_list,
      min_price:      minPrice,
      max_price:      maxPrice,
      sort,
      limit:          pp,
      offset,
      viewer_user_id: req.user?.id || null,
    });

    return res.status(200).json(
      successResponse('Search completed.', {
        query: q?.trim() || '',
        results,
        filters: {
          listing_types,
          category_ids,
          conditions: condition_list,
          min_price:  minPrice,
          max_price:  maxPrice,
          sort,
        },
        pagination: {
          currentPage: cp,
          perPage:     pp,
          totalCount:  total,
          totalPages,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/search/suggestions
   Public — live autocomplete suggestions

   Query params:
     q  — prefix string (min 2 chars)
───────────────────────────────────────────────────────── */
const getSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(200).json(
        successResponse('Suggestions fetched.', { suggestions: [] })
      );
    }

    const suggestions = await searchModel.getSuggestions(q.trim());

    return res.status(200).json(
      successResponse('Suggestions fetched.', { suggestions })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/search/popular
   Public — popular / trending search terms
───────────────────────────────────────────────────────── */
const getPopularSearches = async (req, res, next) => {
  try {
    const popular = await searchModel.getPopularSearches();
    return res.status(200).json(
      successResponse('Popular searches fetched.', { popular })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/search/categories
   Public — categories with live product counts
───────────────────────────────────────────────────────── */
const getCategoriesWithCount = async (req, res, next) => {
  try {
    const categories = await searchModel.getCategoriesWithCount();
    return res.status(200).json(
      successResponse('Categories fetched.', { categories })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  search,
  getSuggestions,
  getPopularSearches,
  getCategoriesWithCount,
};