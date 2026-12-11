// MEMBER 3 - F6: Vote receipt + "My votes"
const express = require('express');
const Vote = require('../models/Vote');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
router.use(requireLogin);

router.get('/', async (req, res, next) => {
  try {
    // .select() deliberately leaves out "candidate" - the page never shows the choice.
    const votes = await Vote.find({ user: req.user._id })
      .select('election receiptCode votedAt')
      .populate('election', 'title startAt endAt')
      .sort({ votedAt: -1 })
      .lean();
    res.render('votes/index', { title: 'My votes', votes });
  } catch (err) {
    next(err);
  }
});

router.get('/receipt/:code', async (req, res, next) => {
  try {
    const vote = await Vote.findOne({ receiptCode: req.params.code, user: req.user._id })
      .select('election receiptCode votedAt')
      .populate('election', 'title')
      .lean();
    if (!vote) return res.status(404).render('error', { title: 'Not found', message: 'Receipt not found.' });
    res.render('votes/receipt', { title: 'Vote receipt', vote });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
