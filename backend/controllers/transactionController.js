const transactionModel = require('../models/transactionModel');
const { successResponse, paginate } = require('../utils/helpers');
const { validatePagination }        = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   GET /api/transactions
   Protected — paginated transaction history for the user

   Query params:
     type   — sale | rent | exchange | donation | all (default)
     page   — integer (default 1)
     limit  — integer (default 20, max 50)
───────────────────────────────────────────────────────── */
const getTransactions = async (req, res, next) => {
  try {
    const { type, page, limit } = req.query;

    const VALID_TYPES = ['sale', 'rent', 'exchange', 'donation', 'all'];
    const filterType  = VALID_TYPES.includes(type) ? type : 'all';

    const { page: cp, limit: pp } = validatePagination(page, limit);
    const { offset, totalPages }  = paginate(cp, pp, 0); // total updated below

    const { transactions, total } = await transactionModel.findByUser(
      req.user.id,
      {
        transaction_type: filterType === 'all' ? null : filterType,
        limit:            pp,
        offset,
      }
    );

    const pagination = paginate(cp, pp, total);

    return res.status(200).json(
      successResponse('Transactions fetched.', {
        transactions,
        pagination: {
          currentPage: pagination.currentPage,
          perPage:     pagination.perPage,
          totalCount:  total,
          totalPages:  pagination.totalPages,
        },
        filter: filterType,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/transactions/:id
   Protected — single transaction detail
───────────────────────────────────────────────────────── */
const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    const transaction = await transactionModel.findById(parseInt(id), req.user.id);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found or you are not a participant.',
      });
    }

    return res.status(200).json(
      successResponse('Transaction fetched.', { transaction })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/transactions/stats
   Protected — aggregated stats for dashboard / profile
───────────────────────────────────────────────────────── */
const getTransactionStats = async (req, res, next) => {
  try {
    const stats = await transactionModel.getTransactionStats(req.user.id);
    return res.status(200).json(
      successResponse('Transaction stats fetched.', { stats })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTransactions,
  getTransactionById,
  getTransactionStats,
};