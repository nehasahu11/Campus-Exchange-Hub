const transactionModel = require('../models/transactionModel');
const { successResponse, paginate } = require('../utils/helpers');
const { validatePagination }        = require('../utils/validators');

const getTransactions = async (req, res, next) => {
  try {
    const { type, page, limit } = req.query;
    const VALID = ['sale','rent','exchange','donation','all'];
    const filter = VALID.includes(type) ? type : 'all';

    const { page: cp, limit: pp } = validatePagination(page, limit);
    const { offset }              = paginate(cp, pp, 0);

    const { transactions, total } = await transactionModel.findByUser(req.user.id, {
      transaction_type: filter === 'all' ? null : filter, limit: pp, offset,
    });

    return res.status(200).json(successResponse('Transactions.', {
      transactions,
      pagination: { currentPage: cp, perPage: pp, totalCount: total, totalPages: Math.ceil(total / pp) },
      filter,
    }));
  } catch (error) { next(error); }
};

const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const transaction = await transactionModel.findById(parseInt(id), req.user.id);
    if (!transaction) return res.status(404).json({ success: false, message: 'Not found.' });
    return res.status(200).json(successResponse('Transaction.', { transaction }));
  } catch (error) { next(error); }
};

const getTransactionStats = async (req, res, next) => {
  try {
    const stats = await transactionModel.getTransactionStats(req.user.id);
    return res.status(200).json(successResponse('Stats.', { stats }));
  } catch (error) { next(error); }
};

module.exports = { getTransactions, getTransactionById, getTransactionStats };