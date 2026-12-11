// MEMBER 3 - F5: Election page + cast a vote (results shown only after closing)
const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const { electionStatus } = require('../utils/status');
const { requireLogin, requireVoter } = require('../middleware/auth');

const router = express.Router();
const ALREADY = 'You have already voted in this election. Each member can vote only once, and a vote cannot be changed.';
const notFound = (res) => res.status(404).render('error', { title: 'Not found', message: 'Election not found.' });

// F6: unique receipt code
function newReceiptCode() {
  const hex = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `VT-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

router.get('/:id', requireLogin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const election = await Election.findById(req.params.id).lean();
    if (!election) return notFound(res);

    const candidates = await Candidate.find({ election: election._id }).sort({ name: 1 }).lean();
    const status = electionStatus(election, candidates.length);
    const myVote = await Vote.findOne({ election: election._id, user: req.user._id })
      .select('receiptCode votedAt').lean(); // never select the candidate

    let results = null;
    if (status === 'closed') {
      const tally = await Vote.aggregate([
        { $match: { election: election._id } },
        { $group: { _id: '$candidate', votes: { $sum: 1 } } },
      ]);
      const map = new Map(tally.map((t) => [t._id.toString(), t.votes]));
      const total = tally.reduce((s, t) => s + t.votes, 0);
      results = candidates
        .map((c) => ({ ...c, votes: map.get(c._id.toString()) || 0 }))
        .sort((a, b) => b.votes - a.votes)
        .map((c) => ({ ...c, pct: total ? Math.round((c.votes / total) * 100) : 0 }));
      results.total = total;
    }
    res.render('elections/show', { title: election.title, election, candidates, status, myVote, results });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/vote', requireVoter, async (req, res, next) => {
  const back = `/elections/${req.params.id}`;
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const election = await Election.findById(req.params.id).lean();
    if (!election) return notFound(res);

    // 1. Only while running
    const count = await Candidate.countDocuments({ election: election._id });
    if (electionStatus(election, count) !== 'running') {
      req.flash('error', 'Voting is only allowed while the election is running.');
      return res.redirect(back);
    }
    // 2. Only once
    if (await Vote.exists({ election: election._id, user: req.user._id })) {
      req.flash('error', ALREADY);
      return res.redirect(back);
    }
    // 3. Only for a candidate of THIS election
    const cid = req.body.candidateId;
    const candidate = mongoose.isValidObjectId(cid)
      ? await Candidate.findOne({ _id: cid, election: election._id })
      : null;
    if (!candidate) {
      req.flash('error', 'Please choose a candidate who belongs to this election.');
      return res.redirect(back);
    }

    const vote = await Vote.create({
      election: election._id, user: req.user._id, candidate: candidate._id, receiptCode: newReceiptCode(),
    });
    res.redirect(`/my-votes/receipt/${vote.receiptCode}`);
  } catch (err) {
    if (err.code === 11000) { // double submit stopped by the unique index
      req.flash('error', ALREADY);
      return res.redirect(back);
    }
    next(err);
  }
});

module.exports = router;
