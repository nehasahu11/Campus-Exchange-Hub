const searchModel = require('../models/searchModel');
const { pool }    = require('../config/db');
const { successResponse, paginate } = require('../utils/helpers');
const { validatePagination }        = require('../utils/validators');

const search = async (req, res, next) => {
  try {
    const { q, listing_type, category_id, condition_type, price_min, price_max, sort, page, limit } = req.query;
    const result = await searchModel.searchProducts({
      q, listing_type, category_id, condition_type, price_min, price_max,
      sort, page, limit, viewer_user_id: req.user?.id || null,
    });
    return res.status(200).json(successResponse('Search results.', {
      products: result.products,
      pagination: {
        currentPage: result.currentPage,
        perPage:     result.perPage,
        totalCount:  result.total,
        totalPages:  Math.ceil(result.total / result.perPage),
      },
      query: q || '',
    }));
  } catch (error) { next(error); }
};

const getSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.status(200).json(successResponse('Suggestions.', { suggestions: [] }));
    const suggestions = await searchModel.getSuggestions(q.trim());
    return res.status(200).json(successResponse('Suggestions.', { suggestions }));
  } catch (error) { next(error); }
};

const getPopularSearches = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT title FROM products WHERE is_available=1 ORDER BY views DESC LIMIT 8`);
    return res.status(200).json(successResponse('Popular searches.', { popular: rows.map(r => r.title) }));
  } catch (error) { next(error); }
};

const getCategoriesWithCount = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.name, c.slug, c.icon, COUNT(p.id) AS product_count
      FROM categories c LEFT JOIN products p ON p.category_id=c.id AND p.is_available=1
      GROUP BY c.id ORDER BY c.name ASC
    `);
    return res.status(200).json(successResponse('Categories with counts.', { categories: rows }));
  } catch (error) { next(error); }
};

module.exports = { search, getSuggestions, getPopularSearches, getCategoriesWithCount };